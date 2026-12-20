---
"@omnidotdev/signet-app": patch
---

Self-hosted installs no longer trust a client-sent `cf-connecting-ip` or `x-real-ip` header for sign-in rate limits or the signer IP recorded in the audit trail. Set `TRUSTED_PROXY_HEADERS=cf-connecting-ip` when the app runs behind Cloudflare.
