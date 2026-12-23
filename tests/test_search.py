from playwright.sync_api import expect


def test_search_suggestions_submit_and_clear(page, live_server):
    page.goto(f"{live_server}/#/home")
    search_input = page.locator("#global-search-input")
    expect(search_input).to_be_visible()

    # Live search suggestions appear while typing
    search_input.fill("Orbital")
    suggestions = page.locator("#search-suggestions")
    expect(suggestions).to_be_visible()
    expect(suggestions).to_contain_text("Lagrange Points & Three-Body Choreography Explained Visually")

    # Submitting filters the Home feed results
    page.locator(".search-submit-btn").click()
    expect(page.locator(".section-title")).to_contain_text('Search Results for "Orbital"')
    grid = page.locator(".video-grid")
    expect(grid).to_contain_text("Lagrange Points & Three-Body Choreography Explained Visually")
    expect(grid).not_to_contain_text("HTML Fundamentals: Semantic Document Architecture")

    # Clearing search restores the full Home experience
    page.locator("#home-clear-search").click()
    expect(page.locator(".hero-headline")).to_be_visible()
    expect(page.locator(".video-grid").first).to_contain_text("HTML Fundamentals: Semantic Document Architecture")


def test_learn_search_across_notes_bookmarks_and_chapters(page, live_server):
    page.goto(f"{live_server}/#/learn")
    study_search = page.locator("#learn-study-search")
    expect(study_search).to_be_visible()

    # Match existing study note
    study_search.fill("landmark")
    results = page.locator("#learn-search-results")
    expect(results).to_contain_text("Study Note")

    # Match existing timestamp bookmark
    study_search.fill("Resonant Filter")
    expect(results).to_contain_text("Bookmark")

    # Match video chapter and jump directly to timestamp
    study_search.fill("Lagrange")
    expect(results).to_contain_text("Chapter")
    results.locator("[data-jump-note]").first.click()
    page.wait_for_url("**/#/watch/*")
    assert "t=" in page.url

