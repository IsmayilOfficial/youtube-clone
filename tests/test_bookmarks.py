import re
from playwright.sync_api import expect


def test_timestamp_bookmarks_crud_jump_reload_and_xss_safety(page, live_server):
    page.goto(f"{live_server}/#/watch/vid-css-systems")
    expect(page.locator("#ts-bookmark-form")).to_be_visible()

    # Seek to 65s (01:05) and capture current timestamp
    page.locator("#player-scrubber").evaluate(
        """(el) => {
            el.value = '65';
            el.dispatchEvent(new Event('input', { bubbles: true }));
        }"""
    )
    page.locator("#ts-capture-now-btn").click()
    expect(page.locator("#ts-bm-time")).to_have_value("01:05")

    xss_label = '<img src=x onerror="window.__bookmarkXss=1"> Grid Trick'
    page.locator("#ts-bm-label").fill(xss_label)
    page.locator("#ts-bm-note").fill("Important subgrid layout note")
    page.locator('#ts-bookmark-form button[type="submit"]').click()

    bm_list = page.locator("#ts-bookmarks-list")
    expect(bm_list).to_contain_text("01:05")
    expect(bm_list).to_contain_text("Grid Trick")
    expect(bm_list).to_contain_text("Important subgrid layout note")
    expect(page.locator("#player-bookmark-pins .player-bookmark-pin")).to_have_count(1)
    assert page.evaluate("() => Boolean(window.__bookmarkXss)") is False

    # Edit bookmark label via modal
    page.locator("[data-bm-edit]").first.click()
    expect(page.locator("#modal-ts-bm-form")).to_be_visible()
    page.locator("#mbm-label").fill("Updated Subgrid Bookmark")
    page.locator('#modal-ts-bm-form button[type="submit"]').click()
    expect(bm_list).to_contain_text("Updated Subgrid Bookmark")

    # Reload and verify persistence + jump-to-timestamp
    page.reload()
    expect(page.locator("#ts-bookmarks-list")).to_contain_text("Updated Subgrid Bookmark")
    expect(page.locator("#player-bookmark-pins .player-bookmark-pin")).to_have_count(1)

    page.locator("[data-bm-jump]").first.click()
    expect(page.locator("#p-time-label")).to_contain_text("01:05")

    # Delete bookmark
    page.locator("[data-bm-del]").first.click()
    expect(page.locator("#player-bookmark-pins .player-bookmark-pin")).to_have_count(0)
    expect(page.locator("#ts-bookmarks-list")).to_contain_text("No timestamp bookmarks yet")


def test_chapter_markers_on_scrubber_navigation(page, live_server):
    page.goto(f"{live_server}/#/watch/vid-web-arch")
    markers = page.locator("#player-chapter-markers .player-chapter-marker")
    expect(markers).to_have_count(4)

    # First chapter (0:00) starts active
    expect(markers.nth(0)).to_have_class(re.compile(r"is-active"))

    # Hovering a chapter marker shows timestamp + chapter title tooltip
    third_marker = markers.nth(2)
    third_marker.hover()
    tooltip = page.locator("#player-scrubber-tooltip")
    expect(tooltip).to_be_visible()
    expect(tooltip).to_contain_text("03:50")
    expect(tooltip).to_contain_text("Interactive forms & native validation")

    # Clicking the chapter marker jumps playback to that chapter's timestamp
    third_marker.click()
    expect(page.locator("#p-time-label")).to_contain_text("03:50")
    expect(third_marker).to_have_class(re.compile(r"is-active"))

