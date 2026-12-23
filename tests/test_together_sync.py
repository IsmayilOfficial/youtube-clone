from playwright.sync_api import expect


def test_two_user_room_sync_host_permissions_and_host_transfer(browser, live_server):
    ctx_host = browser.new_context(viewport={"width": 1280, "height": 800})
    ctx_viewer = browser.new_context(viewport={"width": 1280, "height": 800})

    # Expose viewer's active WebSocket instance so we can verify server-side host enforcement directly
    ctx_viewer.add_init_script(
        """(() => {
            const NativeWS = window.WebSocket;
            window.WebSocket = function(url, protocols) {
                const ws = protocols ? new NativeWS(url, protocols) : new NativeWS(url);
                window.__lastRoomWs = ws;
                return ws;
            };
            window.WebSocket.prototype = NativeWS.prototype;
            window.WebSocket.OPEN = NativeWS.OPEN;
            window.WebSocket.CLOSED = NativeWS.CLOSED;
        })();"""
    )

    page_host = ctx_host.new_page()
    page_viewer = ctx_viewer.new_page()

    try:
        # 1. Host creates a room and is prompted for a nickname before joining
        page_host.goto(f"{live_server}/#/together")
        expect(page_host.locator("#together-create-form")).to_be_visible()
        page_host.locator("#tr-title").fill("Playwright Sync Party")
        page_host.locator('#together-create-form button[type="submit"]').click()

        expect(page_host.locator("#room-nickname-form")).to_be_visible()
        expect(page_host.locator("#together-player-mount")).to_have_count(0)
        page_host.locator("#room-nickname-input").fill("Alice")
        page_host.locator("#room-nick-join-btn").click()

        expect(page_host.locator("#room-conn-text")).to_contain_text("Live Room Sync")
        expect(page_host.locator("#room-role-badge")).to_contain_text("Role: Host")
        room_url = page_host.url

        # 2. Second user opens the room link, must enter nickname, and joins as Viewer
        page_viewer.goto(room_url)
        expect(page_viewer.locator("#room-nickname-form")).to_be_visible()
        expect(page_viewer.locator("#together-player-mount")).to_have_count(0)
        page_viewer.locator("#room-nickname-input").fill("Bob")
        page_viewer.locator("#room-nick-join-btn").click()

        expect(page_viewer.locator("#room-conn-text")).to_contain_text("Live Room Sync")
        expect(page_viewer.locator("#room-role-badge")).to_contain_text("Role: Viewer")
        expect(page_viewer.locator("#room-participants-list")).to_contain_text("Alice")
        expect(page_viewer.locator("#room-participants-list")).to_contain_text("Bob")

        # UI controls are locked for Viewer
        expect(page_viewer.locator("#p-play-btn")).to_be_disabled()
        expect(page_viewer.locator("#p-back-btn")).to_be_disabled()
        expect(page_viewer.locator("#p-fwd-btn")).to_be_disabled()
        expect(page_viewer.locator("#player-scrubber")).to_be_disabled()
        expect(page_viewer.locator("#player-chapter-markers .player-chapter-marker").first).to_be_disabled()
        expect(page_viewer.locator("#p-speed-btn")).to_be_disabled()
        expect(page_viewer.locator("#room-video-select")).to_be_disabled()
        expect(page_viewer.locator("#room-switch-vid-btn")).to_be_disabled()
        expect(page_viewer.locator("#room-queue-select")).to_be_disabled()
        expect(page_viewer.locator("#room-queue-add-btn")).to_be_disabled()
        expect(page_viewer.locator("#room-queue-next-btn")).to_be_disabled()

        # 3. Server rejects spoofed playback/video/queue messages from non-host
        page_viewer.evaluate(
            """() => {
                window.__lastRoomWs.send(JSON.stringify({
                    type: 'player:sync',
                    payload: { isPlaying: true, currentTime: 88, playbackRate: 2 }
                }));
                window.__lastRoomWs.send(JSON.stringify({
                    type: 'video:change',
                    payload: { videoId: 'vid-modular-synth' }
                }));
                window.__lastRoomWs.send(JSON.stringify({
                    type: 'queue:add',
                    payload: { videoId: 'vid-orbital-mechanics' }
                }));
            }"""
        )
        expect(page_viewer.locator("#toast-root")).to_contain_text("Only the room host")
        expect(page_host.locator("#p-play-btn")).to_have_text("Play")
        expect(page_host.locator("#room-video-title")).to_contain_text("HTML Fundamentals")
        expect(page_host.locator("#room-queue-count")).to_have_text("0 queued")

        # 4. Host seeks, plays, changes playback speed, switches video, and manages shared queue -> Viewer syncs
        page_host.locator("#player-scrubber").evaluate(
            """(el) => {
                el.value = '30';
                el.dispatchEvent(new Event('input', { bubbles: true }));
            }"""
        )
        page_host.locator("#p-play-btn").click()
        expect(page_host.locator("#p-play-btn")).to_have_text("Pause")
        expect(page_viewer.locator("#p-play-btn")).to_have_text("Pause")
        page_viewer.wait_for_function(
            "() => Number(document.querySelector('#player-scrubber')?.value || 0) >= 28"
        )

        page_host.locator("#p-speed-btn").click()
        page_host.locator('[data-speed-rate="1.5"]').click()
        expect(page_host.locator("#p-speed-btn")).to_have_text("1.5x")
        expect(page_viewer.locator("#p-speed-btn")).to_have_text("1.5x")

        page_host.locator("#room-queue-select").select_option("vid-orbital-mechanics")
        page_host.locator("#room-queue-add-btn").click()
        expect(page_viewer.locator("#room-queue-count")).to_have_text("1 queued")
        expect(page_viewer.locator("#room-queue-list")).to_contain_text("Lagrange Points")

        page_host.locator("#room-video-select").select_option("vid-modular-synth")
        page_host.locator("#room-switch-vid-btn").click()
        expect(page_viewer.locator("#room-video-title")).to_contain_text(
            "Harmonic Sculpting with Subtractive & FM Synthesis"
        )
        expect(page_viewer.locator("#p-speed-btn")).to_have_text("1.5x")

        page_host.locator("#room-queue-next-btn").click()
        expect(page_viewer.locator("#room-video-title")).to_contain_text("Lagrange Points")
        expect(page_viewer.locator("#room-queue-count")).to_have_text("0 queued")

        # 5. Chat works for all participants
        page_viewer.locator("#room-chat-input").fill("Hello from Bob")
        page_viewer.locator('#room-chat-form button[type="submit"]').click()
        expect(page_host.locator("#room-chat-log")).to_contain_text("Hello from Bob")

        # 6. Host manually transfers host role to Viewer -> roles swap cleanly
        page_host.locator("[data-transfer-host]").click()
        expect(page_viewer.locator("#room-role-badge")).to_contain_text("Role: Host")
        expect(page_host.locator("#room-role-badge")).to_contain_text("Role: Viewer")
        expect(page_host.locator("#p-play-btn")).to_be_disabled()
        expect(page_viewer.locator("#p-play-btn")).to_be_enabled()
        expect(page_viewer.locator("#room-queue-add-btn")).to_be_enabled()

        # Transfer host back to Alice so we also verify disconnect fallback
        page_viewer.locator("[data-transfer-host]").click()
        expect(page_host.locator("#room-role-badge")).to_contain_text("Role: Host")
        expect(page_viewer.locator("#room-role-badge")).to_contain_text("Role: Viewer")

        # 7. Host leaves -> Viewer is promoted to Host and controls unlock
        page_host.close()
        expect(page_viewer.locator("#room-role-badge")).to_contain_text("Role: Host")
        expect(page_viewer.locator("#room-chat-log")).to_contain_text("Bob is now the host.")
        expect(page_viewer.locator("#p-play-btn")).to_be_enabled()
        expect(page_viewer.locator("#room-switch-vid-btn")).to_be_enabled()
        expect(page_viewer.locator("#room-queue-add-btn")).to_be_enabled()

        # Newly promoted host can control playback
        expect(page_viewer.locator("#p-play-btn")).to_have_text("Pause")
        page_viewer.locator("#p-play-btn").click()
        expect(page_viewer.locator("#p-play-btn")).to_have_text("Play")
    finally:
        ctx_host.close()
        ctx_viewer.close()
