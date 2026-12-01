// Google Analytics: Google's own start-up lines, kept in a file so no inline script is needed.
// Page views, scrolling and clicks to other sites are switched on in Google Analytics
// (Admin, Data streams, Enhanced measurement). The four events at the bottom are the site's own.
window.dataLayer = window.dataLayer || [];
function gtag() { dataLayer.push(arguments); }
// No advertising use, whatever the property's settings say (the privacy page promises this).
gtag("set", "allow_google_signals", false);
gtag("set", "allow_ad_personalization_signals", false);
gtag("js", new Date());

// Google's tag loads from here (the page gives its ID as data-tag), but not in browsers run by software:
// crawlers, site checkers and test tools that say so (navigator.webdriver, or a headless, Lighthouse or
// Googlebot browser name). They are not visitors, and counting them hides the people who are.
// Googlebot runs pages it crawls and was counted once as a Google search visit (December 1, 2026).
{
  const automated = navigator.webdriver || /HeadlessChrome|Lighthouse|Googlebot/.test(navigator.userAgent);
  if (!automated) {
    const tag = document.createElement("script");
    tag.async = true;
    tag.src = "https://www.googletagmanager.com/gtm.js?id=" + encodeURIComponent(document.currentScript.dataset.tag);
    document.head.append(tag);
  }
}

// Where visitors stop, and whether they get in touch. Only fixed names written in the page go to Google:
// never anything typed or picked, and never a link's address (the email links carry the message).
// main_test.go fails if this file starts reading values, text, or addresses.
function countSteps() {
  // section_view: a home-page section (its data-count name) reaches the middle of the screen, once per page load
  const seen = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      seen.unobserve(e.target);
      gtag("event", "section_view", { section: e.target.dataset.count });
    }
  }, { rootMargin: "-45% 0px -45% 0px" });
  for (const s of document.querySelectorAll("section[data-count]")) seen.observe(s);

  // contact_click: Amanda's phone number (links marked data-call) or "use my own email" (data-send).
  // Crisis numbers carry no mark, so a tap on 988 or 911 is never counted.
  document.addEventListener("click", (e) => {
    const a = e.target instanceof Element && e.target.closest("[data-call], [data-send]");
    if (a) gtag("event", "contact_click", { method: a.hasAttribute("data-call") ? "phone" : "email" });
  });

  // inquiry_start: the first answer, tap or keystroke anywhere in the contact section
  document.querySelector("#contact")?.addEventListener("input", () => gtag("event", "inquiry_start"), { once: true });

  // inquiry_sent: site.js announces a message Amanda's inbox accepted
  document.addEventListener("ash:sent", () => gtag("event", "inquiry_sent"));
}
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", countSteps);
else countSteps();
