# Code0 Usage Notes

## Activity 1: Review of the Monitor model
- **Task:** Review server/models/Monitor.js.
- **How Code0 helped:** It explained the file and found that the history list grows without any limit.
- **What I verified:** I checked the code and saw that history has no size limit.
- **Outcome:** Limited history to the latest 1,440 checks in the monitoring code. Fixed.

## Review of Dashboard.jsx
- What I asked: up to 3 problems, without changing the code.
- What Code0 said: duplicate React keys, old error messages staying, and hidden server errors.
- What I changed: fixed the old error message with a separate loadError state.
- What I skipped: duplicate keys (very unlikely here) and server error text (minor).
- What I learned: check AI suggestions before using them.
## Activity 3: Review of URL validation (SSRF protection)
- **Task:** Explain server/utils/validateUrl.js and list weaknesses, without changing code.
- **How Code0 helped:** It explained the DNS lookup and IP checks, and suggested 3 weaknesses.
- **What was verified:** Compared with validateUrl.js and checker.js. ::1 and fc00::/7 are not in the block list; they are rejected by the public IPv6 range rule. The checker does not follow redirects, so the redirect risk does not apply. The missing DNS timeout when adding a URL is correct.
- **Outcome:** No code change. Added the real limitations to the README.
