import json
import time
from playwright.sync_api import expect


def _get_saved_progress(page, video_id: str) -> int:
    return page.evaluate(
        """(vid) => {
            const raw = localStorage.getItem('isitube_platform_state_v1');
            if (!raw) return 0;
            const parsed = JSON.parse(raw);
            const entry = (parsed.watchHistory || []).find((h) => h.videoId === vid);
            return entry ? Number(entry.progressSec) || 0 : 0;
        }""",
        video_id,
    )


def _seek_scrubber(page, seconds: int) -> None:
    page.locator("#player-scrubber").evaluate(
        """(el, sec) => {
            el.value = String(sec);
            el.dispatchEvent(new Event('input', { bubbles: true }));
        }""",
        seconds,
    )


def test_watch_progress_saves_and_resumes_without_reset(page, live_server):
    video_id = "vid-css-systems"
    page.goto(f"{live_server}/#/watch/{video_id}")
    expect(page.locator("#p-play-btn")).to_be_visible()

    # Seek to 40s and start playback so the 5-second periodic save triggers
    _seek_scrubber(page, 40)
    expect(page.locator("#p-time-label")).to_contain_text("00:40")

    page.locator("#p-play-btn").click()
    expect(page.locator("#p-play-btn")).to_have_text("Pause")

    # Wait > 5 seconds for periodic onTimeUpdate persistence
    time.sleep(5.4)
    page.locator("#p-play-btn").click()
    expect(page.locator("#p-play-btn")).to_have_text("Play")

    saved_before_leave = _get_saved_progress(page, video_id)
    assert saved_before_leave >= 44, f"Expected saved progress >= 44s, got {saved_before_leave}"

    # Navigate away to Home and verify resume progress bar renders on the card
    page.goto(f"{live_server}/#/home")
    expect(page.locator(".hero-headline")).to_be_visible()
    css_card = page.locator(f'.video-card[data-video-id="{video_id}"]').first
    expect(css_card.locator(".progress-fill")).to_be_visible()
    expect(css_card).to_contain_text("Resume")

    page.goto(f"{live_server}/#/watch/{video_id}")
    expect(page.locator("#p-play-btn")).to_be_visible()

    # Opening without ?t= must not reset saved progress to 0
    saved_after_reopen = _get_saved_progress(page, video_id)
    assert saved_after_reopen >= 44, f"Opening video reset saved progress to {saved_after_reopen}"

    resumed_val = float(page.locator("#player-scrubber").input_value())
    assert resumed_val >= 44, f"Expected resumed player time >= 44s, got {resumed_val}"


def test_explicit_t_param_overrides_saved_progress(page, live_server):
    video_id = "vid-css-systems"
    page.goto(f"{live_server}/#/watch/{video_id}")
    expect(page.locator("#p-play-btn")).to_be_visible()

    # Save progress at 35s on pause
    _seek_scrubber(page, 35)
    page.locator("#p-play-btn").click()
    page.locator("#p-play-btn").click()
    assert _get_saved_progress(page, video_id) >= 35

    # Explicit ?t=120 must override saved progress
    page.goto(f"{live_server}/#/watch/{video_id}?t=120")
    expect(page.locator("#p-time-label")).to_contain_text("02:00")
    assert float(page.locator("#player-scrubber").input_value()) == 120
