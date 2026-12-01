---
"@omnidotdev/signet-app": patch
---

Fixed document, template and signing actions failing when the same request renewed the sign-in, which could also sign the person out at the next renewal
