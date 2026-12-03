import type { Post } from './content/posts';

/**
 * "Preview from admin" navigation.
 *
 * Pages opened from the admin screen (the About page, or a post being written) are pushed as
 * history entries tagged `{ from: 'admin', depth }`. While such a page is shown, the admin screen
 * stays mounted but hidden, so its open tab and unsaved edits survive; going back returns to it.
 * `depth` counts how many entries away from the admin screen we are (following a related-post
 * link inside a preview adds one), so "back to admin" can jump straight there.
 */
const FROM_ADMIN = 'admin';

/** Address used to preview a post that has never been saved (and so has no slug yet). */
export const DRAFT_PREVIEW_SLUG = 'ban-nhap';
const ADMIN_SCROLL_KEY = 'daiduong-admin-scroll';

interface AdminPreviewState {
  from: typeof FROM_ADMIN;
  depth: number;
}

/** Unsaved post being previewed (kept in memory only; a reload falls back to the saved post). */
let draftPreview: Post | null = null;

function adminState(): AdminPreviewState | null {
  const s = history.state as Partial<AdminPreviewState> | null;
  return s?.from === FROM_ADMIN ? { from: FROM_ADMIN, depth: s.depth ?? 1 } : null;
}

/** Open `#hash` as a preview from the admin screen; pass `draft` to show unsaved post content. */
export function previewFromAdmin(hash: string, draft?: Post) {
  draftPreview = draft ?? null;
  try {
    sessionStorage.setItem(ADMIN_SCROLL_KEY, String(window.scrollY));
  } catch {
    // storage unavailable — we just won't restore the scroll position
  }
  const state: AdminPreviewState = { from: FROM_ADMIN, depth: 1 };
  history.pushState(state, '', `${window.location.pathname}${window.location.search}#${hash}`);
  window.dispatchEvent(new PopStateEvent('popstate', { state }));
}

/** Whether the current history entry was reached from the admin screen. */
export function isFromAdmin(): boolean {
  return adminState() !== null;
}

/**
 * Called on a plain hash navigation (e.g. a related-post link) that started inside an admin preview:
 * tags the new entry so we stay in preview mode and remember it is one step further from the admin.
 */
export function carryAdminPreview(prevDepth: number) {
  const state: AdminPreviewState = { from: FROM_ADMIN, depth: prevDepth + 1 };
  history.replaceState(state, '');
}

/** How many history entries back the admin screen is (1 for a direct preview). */
export function adminDepth(): number {
  return adminState()?.depth ?? 1;
}

/** Go back to the admin screen, however many previews deep we are. */
export function backToAdmin() {
  history.go(-adminDepth());
}

/** The unsaved draft for `slug`, if that is what the admin asked to preview. */
export function draftPreviewFor(slug: string): Post | undefined {
  return draftPreview && draftPreview.slug === slug ? draftPreview : undefined;
}

/** Scroll position of the admin screen when the preview was opened. */
export function savedAdminScroll(): number {
  try {
    return Number(sessionStorage.getItem(ADMIN_SCROLL_KEY)) || 0;
  } catch {
    return 0;
  }
}
