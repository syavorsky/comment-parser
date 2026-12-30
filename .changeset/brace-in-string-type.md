---
'comment-parser': patch
---

Do not count braces inside string literal types, so `{'{' | '}'}` and `{{a: "}"}}` parse.
