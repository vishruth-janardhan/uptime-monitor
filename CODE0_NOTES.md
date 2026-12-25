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