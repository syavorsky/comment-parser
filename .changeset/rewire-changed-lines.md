---
'comment-parser': minor
---

`rewireSource` and `rewireSpecs` now account for added and removed lines and tags. Before, `rewireSource` left `undefined` in place of a removed line, and `rewireSpecs` ignored removed lines and could drop existing ones when a line was added.
