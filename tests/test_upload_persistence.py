from playwright.sync_api import expect


def test_uploaded_video_persists_in_indexeddb_after_reload_and_deletes(page, live_server, tmp_path):
    sample_bytes = b"\x1a\x45\xdf\xa3" + b"\x00" * 2044
    sample_file = tmp_path / "sample-clip.webm"
    sample_file.write_bytes(sample_bytes)

    page.goto(f"{live_server}/#/studio?tab=upload")
    expect(page.locator("#studio-upload-form")).to_be_visible()

    page.locator("#up-title").fill("IndexedDB Reload Persistence Clip")
    page.locator("#up-dur").fill("90")
    page.locator("#up-desc").fill("Verifying uploaded media survives page reload.")
    page.locator("#up-file").set_input_files(str(sample_file))
    page.locator("#up-submit-btn").click()

    # Redirects to #/watch/vid-user-...
    page.wait_for_url("**/#/watch/vid-user-*")
    video_id = page.url.split("/#/watch/")[-1].split("?")[0]

    video_el = page.locator("#isi-native-video")
    expect(video_el).to_be_visible()
    initial_src = video_el.get_attribute("src") or ""
    assert initial_src.startswith("blob:"), f"Expected blob: URL, got {initial_src}"

    # Full browser reload must recreate the blob: URL from IndexedDB
    page.reload()
    expect(page.locator("#isi-native-video")).to_be_visible()
    reloaded_src = page.locator("#isi-native-video").get_attribute("src") or ""
    assert reloaded_src.startswith("blob:"), f"Expected recreated blob: URL after reload, got {reloaded_src}"

    blob_info = page.evaluate(
        """async (src) => {
            const res = await fetch(src);
            const blob = await res.blob();
            return { size: blob.size, type: blob.type };
        }""",
        reloaded_src,
    )
    assert blob_info["size"] == len(sample_bytes)

    # Deleting the video from Studio must remove it from both UI and IndexedDB
    page.goto(f"{live_server}/#/studio?tab=videos")
    del_btn = page.locator(f'[data-del-vid="{video_id}"]')
    expect(del_btn).to_be_visible()
    del_btn.click()

    expect(page.locator(f'[data-del-vid="{video_id}"]')).to_have_count(0)

    idb_has_record = page.evaluate(
        """(vid) => new Promise((resolve, reject) => {
            const req = indexedDB.open('isitube_media_db', 1);
            req.onerror = () => reject(req.error);
            req.onsuccess = () => {
                const db = req.result;
                if (!db.objectStoreNames.contains('videos')) return resolve(false);
                const tx = db.transaction('videos', 'readonly');
                const getReq = tx.objectStore('videos').get(vid);
                getReq.onsuccess = () => resolve(Boolean(getReq.result));
                getReq.onerror = () => reject(getReq.error);
            };
        })""",
        video_id,
    )
    assert idb_has_record is False, "IndexedDB record should be deleted when video is deleted"


def test_studio_upload_with_custom_checkpoint_quiz(page, live_server):
    page.goto(f"{live_server}/#/studio?tab=upload")
    expect(page.locator("#studio-upload-form")).to_be_visible()

    page.locator("#up-title").fill("Quiz Enabled Architecture Talk")
    page.locator("#up-dur").fill("120")
    page.locator("#up-desc").fill("Testing custom checkpoint quiz authoring.")
    page.locator("#up-quiz-enabled").check()
    page.locator("#up-quiz-question").fill("What stores uploaded video blobs across reloads?")
    page.locator("#up-quiz-opt-0").fill("Session cookies")
    page.locator("#up-quiz-opt-1").fill("IndexedDB")
    page.locator("#up-quiz-correct").select_option("1")
    page.locator("#up-quiz-explanation").fill("IndexedDB persists binary File blobs reliably.")
    page.locator("#up-submit-btn").click()

    page.wait_for_url("**/#/watch/vid-user-*")
    expect(page.locator("text=Mini-Quiz Check")).to_be_visible()
    expect(page.locator("text=What stores uploaded video blobs across reloads?")).to_be_visible()
    page.locator('[data-quiz-opt="1"]').click()
    expect(page.locator("text=Correct — IndexedDB persists binary File blobs reliably.")).to_be_visible()

