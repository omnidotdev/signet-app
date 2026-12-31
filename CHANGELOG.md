# @omnidotdev/signet-app

## 0.10.0

### Minor Changes

- [#121](https://github.com/omnidotdev/signet-app/pull/121) [`8063a9a`](https://github.com/omnidotdev/signet-app/commit/8063a9a9bd74522a49a5b5b73e787254a4669e3e) Thanks [@coopbri](https://github.com/coopbri)! - Mark a text field as sensitive, for a tax ID like an SSN or EIN: its value is encrypted, shown masked, and never emailed. Signet also includes a built-in W-9 template.

### Patch Changes

- [#126](https://github.com/omnidotdev/signet-app/pull/126) [`de47080`](https://github.com/omnidotdev/signet-app/commit/de470800e79b6973fde9998d17ca066d0f9f2289) Thanks [@coopbri](https://github.com/coopbri)! - Self-hosted installs no longer trust a client-sent `cf-connecting-ip` or `x-real-ip` header for sign-in rate limits or the signer IP recorded in the audit trail. Set `TRUSTED_PROXY_HEADERS=cf-connecting-ip` when the app runs behind Cloudflare.

- [#123](https://github.com/omnidotdev/signet-app/pull/123) [`353d61b`](https://github.com/omnidotdev/signet-app/commit/353d61bce2cddccaaec9e31f73693aa8cf816d80) Thanks [@coopbri](https://github.com/coopbri)! - A workspace address typed with capital letters, like /@Acme, now opens the workspace at its lowercase address.

- [#131](https://github.com/omnidotdev/signet-app/pull/131) [`0796f31`](https://github.com/omnidotdev/signet-app/commit/0796f3171e72bc32949f69ffad73ef7b00f67c5b) Thanks [@coopbri](https://github.com/coopbri)! - The buttons on the page shown after signing are now the same size.

- [#125](https://github.com/omnidotdev/signet-app/pull/125) [`2c2436d`](https://github.com/omnidotdev/signet-app/commit/2c2436db2d8a221678b723a527047e522b239a7d) Thanks [@coopbri](https://github.com/coopbri)! - The signing completion page stacks its download and certificate buttons cleanly, checkboxes use the standard style with a pointer cursor, and downloaded files get clean names like `matterforge-partner-onboarding.pdf`.

- [#124](https://github.com/omnidotdev/signet-app/pull/124) [`5035f17`](https://github.com/omnidotdev/signet-app/commit/5035f1700baaf8bdec0f799ea1cc6f896821b238) Thanks [@coopbri](https://github.com/coopbri)! - A Social Security or employer ID number now fills the form's boxes one character at a time while you type, the same way it prints on the signed copy.

- [#94](https://github.com/omnidotdev/signet-app/pull/94) [`78d9e13`](https://github.com/omnidotdev/signet-app/commit/78d9e1386d02102b96684ac4614b2cf67266aafa) Thanks [@coopbri](https://github.com/coopbri)! - Dialogs, confirmations, menus, cards, avatars, and tables now use the shared Omni components, so they match the rest of Omni: dialogs keep a gutter on phones and scroll when tall, menu items show a pointer, and long menus scroll instead of clipping.

  Press `?` anywhere, or pick "Keyboard shortcuts" in the command palette, to see every keyboard shortcut.

## 0.9.2

### Patch Changes

- [#114](https://github.com/omnidotdev/signet-app/pull/114) [`65f8b39`](https://github.com/omnidotdev/signet-app/commit/65f8b39ef5eefa01aee95cbac583d9bdd10a4a73) Thanks [@coopbri](https://github.com/coopbri)! - Signing in to Signet works again. After the last update, signing in could bring you back to the same page still signed out; Signet now picks up your sign-in as before.

- [#119](https://github.com/omnidotdev/signet-app/pull/119) [`f9f7fc8`](https://github.com/omnidotdev/signet-app/commit/f9f7fc801883c06812b6317d3fee33eb2c334661) Thanks [@coopbri](https://github.com/coopbri)! - The app now serves its own robots.txt and sitemap.xml, so search engines find its public pages at their current address. The structured data in each page's head is now escaped safely.

- [#120](https://github.com/omnidotdev/signet-app/pull/120) [`0f7d561`](https://github.com/omnidotdev/signet-app/commit/0f7d56126e49655eb217e7bf1da2580e2d2463cf) Thanks [@coopbri](https://github.com/coopbri)! - Stay signed in when you sign in to another Omni app.

- [#118](https://github.com/omnidotdev/signet-app/pull/118) [`7895afe`](https://github.com/omnidotdev/signet-app/commit/7895afedb1f045927456590e8c9e7f203c9d95b9) Thanks [@coopbri](https://github.com/coopbri)! - Updates TanStack Start to fix a cross-site scripting issue.

## 0.9.1

### Patch Changes

- [#112](https://github.com/omnidotdev/signet-app/pull/112) [`a679247`](https://github.com/omnidotdev/signet-app/commit/a6792474d0f902320733b6d880634bc10d9c1592) Thanks [@coopbri](https://github.com/coopbri)! - Restore a sign-in that ended in Omni (signed out and in again elsewhere) instead of showing pages with no workspaces. One tab signs in again and the others follow, so signing in again in several tabs no longer fails. If that does not work, the page offers a "Sign in again" button.

## 0.9.0

### Minor Changes

- [#99](https://github.com/omnidotdev/signet-app/pull/99) [`26e1ae9`](https://github.com/omnidotdev/signet-app/commit/26e1ae96d104e2fa5dca5ce91a3af27ded384111) Thanks [@coopbri](https://github.com/coopbri)! - Signing in or out of Omni in another app now carries over here

- [#98](https://github.com/omnidotdev/signet-app/pull/98) [`8c001c0`](https://github.com/omnidotdev/signet-app/commit/8c001c052236cd13c28204620c055e5346f4fdc4) Thanks [@coopbri](https://github.com/coopbri)! - Links from Signet to your Omni account (Upgrade, Manage subscription, New workspace) now open it as the same account you use in Signet, even when another account is signed in on the browser

### Patch Changes

- [#101](https://github.com/omnidotdev/signet-app/pull/101) [`93a5f62`](https://github.com/omnidotdev/signet-app/commit/93a5f62930b16b90e85e89a63cae6fcbaffe69a5) Thanks [@coopbri](https://github.com/coopbri)! - A tab left open across an update now moves onto the latest version: coming back to an idle tab reloads it, and while something would be lost (typed text, a running request, or an open dialog) a "Signet has been updated" notice offers a Reload button. A page that hits a file removed by an update reloads once instead of showing an error

- [#111](https://github.com/omnidotdev/signet-app/pull/111) [`606c007`](https://github.com/omnidotdev/signet-app/commit/606c007fc6ff453ae9c5b4b6345852acc2925524) Thanks [@coopbri](https://github.com/coopbri)! - The "has been updated" notice no longer appears when nothing you use changed, and Reload always lands on the new version

- [#105](https://github.com/omnidotdev/signet-app/pull/105) [`53af9ad`](https://github.com/omnidotdev/signet-app/commit/53af9ad5ea6d5d40854ff051f7d013d1479fdac1) Thanks [@coopbri](https://github.com/coopbri)! - The workspace billing page now shows the plan the workspace is actually on, with a loading placeholder until it is known, instead of always reading Free. Workspace and resource pages no longer crash: an unknown workspace or resource shows a not-found message with a way back, and a just-created workspace's pages load instead of staying blank

- [#103](https://github.com/omnidotdev/signet-app/pull/103) [`c6ce95c`](https://github.com/omnidotdev/signet-app/commit/c6ce95cfe4245930130966e15a02f9943a776005) Thanks [@coopbri](https://github.com/coopbri)! - Fixed document, template and signing actions failing when the same request renewed the sign-in, which could also sign the person out at the next renewal

- [#93](https://github.com/omnidotdev/signet-app/pull/93) [`65beaf4`](https://github.com/omnidotdev/signet-app/commit/65beaf439d0fcdcfc0316c87a7911b087965e761) Thanks [@coopbri](https://github.com/coopbri)! - Dropdowns now match the rest of the interface.

- [#107](https://github.com/omnidotdev/signet-app/pull/107) [`60038a1`](https://github.com/omnidotdev/signet-app/commit/60038a17b66fc93faa433302eeb9ebfdeb37f66d) Thanks [@coopbri](https://github.com/coopbri)! - The share image now gets a new URL whenever it changes, so link previews on Threads, X, LinkedIn, and chat apps show the current image instead of a cached one

- [#102](https://github.com/omnidotdev/signet-app/pull/102) [`e7abf7b`](https://github.com/omnidotdev/signet-app/commit/e7abf7bcef43faf5a11b60f56ed43fa0f0bdebe6) Thanks [@coopbri](https://github.com/coopbri)! - Plan limits and features are read correctly whatever form the billing service sends them in.

- [#92](https://github.com/omnidotdev/signet-app/pull/92) [`6fd8ba1`](https://github.com/omnidotdev/signet-app/commit/6fd8ba1d0ef4d28b3f4dbad5de2f0db215b4b895) Thanks [@coopbri](https://github.com/coopbri)! - A failed workspace lookup now logs only the error message instead of the whole error object, by moving to `@omnidotdev/providers` v0.2.0.

- [#89](https://github.com/omnidotdev/signet-app/pull/89) [`60508ca`](https://github.com/omnidotdev/signet-app/commit/60508ca79239fa83615338a86d607be7580b90b0) Thanks [@coopbri](https://github.com/coopbri)! - Fix pages failing to load (HTTP 431) for accounts that belong to many workspaces

- [#96](https://github.com/omnidotdev/signet-app/pull/96) [`1c79c3a`](https://github.com/omnidotdev/signet-app/commit/1c79c3a6740593b226a74cae3bbc5eb7c8a63bc1) Thanks [@coopbri](https://github.com/coopbri)! - Sign-in session data sent to the browser no longer includes the session token

- [#97](https://github.com/omnidotdev/signet-app/pull/97) [`67da162`](https://github.com/omnidotdev/signet-app/commit/67da162e78ac496a67e3c5bf9ab704ddeb238317) Thanks [@coopbri](https://github.com/coopbri)! - Your sign-in token now stays out of reach of scripts running on the page, so the session read from the browser no longer carries it

- [#106](https://github.com/omnidotdev/signet-app/pull/106) [`a3f21f5`](https://github.com/omnidotdev/signet-app/commit/a3f21f563d6b81560b5f298b591d93a5e6c9d67f) Thanks [@coopbri](https://github.com/coopbri)! - A brief network or sign-in service hiccup while your sign-in renews in the background no longer signs you out. The renewal is retried first, and you are only asked to sign in again when your sign-in has really ended

- [#100](https://github.com/omnidotdev/signet-app/pull/100) [`ff64aad`](https://github.com/omnidotdev/signet-app/commit/ff64aad151c0ab3454eb3f66660a648c29e0df87) Thanks [@coopbri](https://github.com/coopbri)! - Opening a signed-in page while signed out, such as a link from a notification email, now signs you in and returns you to that page instead of dropping you on the home page.

- [#104](https://github.com/omnidotdev/signet-app/pull/104) [`8a9250c`](https://github.com/omnidotdev/signet-app/commit/8a9250c23727a9c17cd2f39ee4b42b4255fe5c85) Thanks [@coopbri](https://github.com/coopbri)! - Picking a workspace for a plan on the pricing page now shows its logo, name, Personal badge and handle, and the workspaces page and your profile list each workspace with its logo, name and handle the same way. The signing sidebar scrolls on its own without dragging the page along, and the page behind an open dialog now stays put where you left it instead of jumping to the top.

## 0.8.1

### Patch Changes

- [#87](https://github.com/omnidotdev/signet-app/pull/87) [`da6d649`](https://github.com/omnidotdev/signet-app/commit/da6d6490ceaef5a43a30e43e08163b4f65e89023) Thanks [@coopbri](https://github.com/coopbri)! - Sending without an account no longer shows a "Track status" link, which carried a private token in its address

## 0.8.0

### Minor Changes

- [#86](https://github.com/omnidotdev/signet-app/pull/86) [`28898aa`](https://github.com/omnidotdev/signet-app/commit/28898aa5faa016622a2eab5a5c93c266ee126484) Thanks [@coopbri](https://github.com/coopbri)! - Sending a document now asks for an optional note to signers and how long the request stays open (120 days by default). Signers see the note and the deadline, an expired or canceled link says so up front, and a signer waiting on others is told the final copy comes by email instead of being offered a download that is not ready yet. Documents show when they expire and an "Expired" status

### Patch Changes

- [#83](https://github.com/omnidotdev/signet-app/pull/83) [`29fbf52`](https://github.com/omnidotdev/signet-app/commit/29fbf525e64b82a778aee12d3b26e02731e2fc16) Thanks [@coopbri](https://github.com/coopbri)! - A document signed for yourself downloads under the document's name, matching the other downloads

- [#81](https://github.com/omnidotdev/signet-app/pull/81) [`9b8234e`](https://github.com/omnidotdev/signet-app/commit/9b8234e48b26e685c1b2ae4c69d3ecd94df7798d) Thanks [@coopbri](https://github.com/coopbri)! - Document activity now shows every event in sentence case ("Signed", "Identity verified", "Signer added") with the signed check icon, instead of raw lowercase event names

- [#84](https://github.com/omnidotdev/signet-app/pull/84) [`0f3e2f8`](https://github.com/omnidotdev/signet-app/commit/0f3e2f83bc0a82da09f34530993dde97e74c31c7) Thanks [@coopbri](https://github.com/coopbri)! - Buy and manage plans on the Omni account hub. A paid plan on the pricing page now opens the hub's confirm step for that plan and workspace, and Manage subscription on a workspace's billing page opens plan management on the hub; both come back to Signet. The in-app checkout, billing portal, and cancel and renew actions are removed.

- [#85](https://github.com/omnidotdev/signet-app/pull/85) [`316ec8e`](https://github.com/omnidotdev/signet-app/commit/316ec8e417a68d9ea3a371c32879e0fb551a4121) Thanks [@coopbri](https://github.com/coopbri)! - The profile page loads again. It failed while looking up a plan for the signed-in user, but plans belong to workspaces, so the profile now lists your workspaces with a link to each one's billing. Workspace pages also read their workspace correctly when opened directly.

  A workspace's billing page no longer offers an upgrade while there are no paid plans to upgrade to.

## 0.7.0

### Minor Changes

- [#75](https://github.com/omnidotdev/signet-app/pull/75) [`4dabe29`](https://github.com/omnidotdev/signet-app/commit/4dabe294d2055aa9cde14f62ece164dbf6081917) Thanks [@coopbri](https://github.com/coopbri)! - Review before sending: a signed-in upload opens in the field editor with each signer's fields in place, and nothing is emailed until Send (signing it yourself opens it to place your signature, then sign). Documents now read like a PDF reader: a wider layout with the signing controls beside the document, sharp pages that render as you scroll, text you can find with Ctrl/Cmd+F and select, and zoom with a page counter

### Patch Changes

- [#73](https://github.com/omnidotdev/signet-app/pull/73) [`70530ac`](https://github.com/omnidotdev/signet-app/commit/70530acc3260f1c7cff7c648d8f7098051950d42) Thanks [@coopbri](https://github.com/coopbri)! - Signing page previews match the signed PDF: a typed signature sits on the signing line at full size (handwriting flourishes are no longer clipped), and the date is a read-only "date signed" in body-text size that always fits its box

## 0.6.1

### Patch Changes

- [#71](https://github.com/omnidotdev/signet-app/pull/71) [`cce5843`](https://github.com/omnidotdev/signet-app/commit/cce5843695fcf99b9e9ae8b525ea5d1bafe145a0) Thanks [@coopbri](https://github.com/coopbri)! - Signing page: the "go to" guide hides while its field is on screen, signing spots stay tinted in the signer's color once filled, typed signatures and dates preview in the ink they are stamped in, and the toolbar only mentions automatic dates when the document has date fields

## 0.6.0

### Minor Changes

- [#70](https://github.com/omnidotdev/signet-app/pull/70) [`6ca0e02`](https://github.com/omnidotdev/signet-app/commit/6ca0e0256abd0765ab037b41c8570e10d288f564) Thanks [@coopbri](https://github.com/coopbri)! - Upload a new version of a document. From a sent, completed, declined, or voided
  document, "Upload new version" takes a new file and opens the next version as a
  draft with the same signers and fields, ready to review and send. Replacing a
  document still out for signature asks for confirmation first, since it voids the
  current request; a completed document is kept as the record of what was signed.
  The document page shows the version number and links to the previous and latest
  versions.

### Patch Changes

- [#67](https://github.com/omnidotdev/signet-app/pull/67) [`d77dad8`](https://github.com/omnidotdev/signet-app/commit/d77dad87a4dd48aee05cfa9a74ae3ed889d72910) Thanks [@coopbri](https://github.com/coopbri)! - Show typed signatures at the size the signed document will use. The signature
  style picker now previews each handwriting face at a matched visual size (the
  flowing style no longer looks tiny), and the signature and initials fields on the
  document size their text to the field the same way the signed PDF does, instead
  of inheriting the page font size and getting clipped.

## 0.5.0

### Minor Changes

- [#65](https://github.com/omnidotdev/signet-app/pull/65) [`bccf96a`](https://github.com/omnidotdev/signet-app/commit/bccf96a4b58c4b53fec86645133426bdb6a8024c) Thanks [@coopbri](https://github.com/coopbri)! - Add an API keys section to the Profile page for sending documents from your own
  systems. Create a named key (its secret is shown once, with a copy button), see
  when each key was created and last used, and revoke a key behind a confirmation.

- [#62](https://github.com/omnidotdev/signet-app/pull/62) [`5f2122a`](https://github.com/omnidotdev/signet-app/commit/5f2122ac105760194dbbf4b2f7bd7c13cbb6dfd8) Thanks [@coopbri](https://github.com/coopbri)! - Let signers pick a handwriting style when they type their signature: classic,
  flowing, bold script, or handwritten. Each option previews the signer's own name,
  the document's signature and initials fields preview in the chosen style, and the
  choice is remembered with the saved signature. The faces are self-hosted, so no
  third-party font requests are made.

- [#64](https://github.com/omnidotdev/signet-app/pull/64) [`da3f343`](https://github.com/omnidotdev/signet-app/commit/da3f34378c4dad8f19236a08a02bf96a0e6ba227) Thanks [@coopbri](https://github.com/coopbri)! - Multi-signer templates and bulk send. Starting from a template now asks for a
  signer for each of its roles ("Signer 1", "Signer 2", ...), so every field lands
  with the right person; additional signers can still be added. A new Bulk send
  action sends a template to many recipients from a pasted or uploaded CSV (a name
  and email per signer role on each line), previewing how many documents will go
  out and flagging problem lines before anything is sent.

## 0.4.0

### Minor Changes

- [#60](https://github.com/omnidotdev/signet-app/pull/60) [`79e41fb`](https://github.com/omnidotdev/signet-app/commit/79e41fb0e4ec9cd93679d437a5b3054d3637c76a) Thanks [@coopbri](https://github.com/coopbri)! - Accept Word document (.docx) uploads in the upload card, alongside PDF and images,
  through the file picker and drag-and-drop. The server converts the document to PDF
  before signing.

- [#59](https://github.com/omnidotdev/signet-app/pull/59) [`fa561fb`](https://github.com/omnidotdev/signet-app/commit/fa561fb4d05d5706a0e18a456de8a894ce04764f) Thanks [@coopbri](https://github.com/coopbri)! - Let senders upload an image (PNG or JPEG), not only a PDF. The upload card accepts
  images in the file picker and by drag-and-drop, validates the choice, and the
  server places the image onto a PDF page before signing. An unsupported file gets a
  clear, actionable message.

- [#58](https://github.com/omnidotdev/signet-app/pull/58) [`e6583ac`](https://github.com/omnidotdev/signet-app/commit/e6583ace15dffe3d60b74c762a244200caae6d01) Thanks [@coopbri](https://github.com/coopbri)! - Let senders style the fields they place in the editor. A date field gains a date
  format (ISO, US, EU, or a long "Month D, YYYY" style), and any field gains an ink
  color for its mark. The signing page previews both the chosen date format and the
  color, so what the signer sees matches the signed document.

### Patch Changes

- [#56](https://github.com/omnidotdev/signet-app/pull/56) [`286551b`](https://github.com/omnidotdev/signet-app/commit/286551b6d36dea36d3ae423f2f00b67dd98df49e) Thanks [@coopbri](https://github.com/coopbri)! - Keep the signing guide reachable after the signer first sees their signature.
  The floating "go to your signature" prompt previously retired for good the
  moment the signature scrolled into view, so scrolling back up left nothing to
  lead the signer down to where they sign. The guide is now persistent and driven
  purely by whether its target is on screen: it hides while the next field or the
  signature is in view and reappears whenever the signer scrolls away from it.

## 0.3.0

### Minor Changes

- [#53](https://github.com/omnidotdev/signet-app/pull/53) [`b356b5c`](https://github.com/omnidotdev/signet-app/commit/b356b5c6e29fedcf05bf3ee645306b4ff8496e02) Thanks [@coopbri](https://github.com/coopbri)! - Add signer identity verification by emailed one-time code. Senders can require
  it from the send surface (every signer then needs an email), and a signer is
  shown a verification screen that emails them a code to enter before the
  document opens. The code screen works in the native signer flow and, server
  rendered, without client JavaScript.

### Patch Changes

- [#55](https://github.com/omnidotdev/signet-app/pull/55) [`9e94c3a`](https://github.com/omnidotdev/signet-app/commit/9e94c3a7c19cbca09993010f738aecd5099c39ef) Thanks [@coopbri](https://github.com/coopbri)! - Fix the signing guide not appearing when a signer's signature is pre-filled
  from their name. Because the pre-filled name counted as an adopted signature,
  every signature field was treated as already complete, so the floating "go to
  your signature" prompt never showed and there was nothing to lead the signer
  down to where they sign. The guide now falls back to the signature for review
  until the signer has reached it.

## 0.2.0

### Minor Changes

- [#51](https://github.com/omnidotdev/signet-app/pull/51) [`ea23ae5`](https://github.com/omnidotdev/signet-app/commit/ea23ae55b0b786421a50cc5865f54a5f56dd6e1a) Thanks [@coopbri](https://github.com/coopbri)! - Forward the signer's origin IP and browser user-agent through the sign and sign-as-me proxies so the Signet API can record them in the audit trail, and require electronic-records (ESIGN / UETA) consent on the "sign it myself" quick-sign path with a consent checkbox that gates the action.

## 0.1.1

### Patch Changes

- [#49](https://github.com/omnidotdev/signet-app/pull/49) [`063908a`](https://github.com/omnidotdev/signet-app/commit/063908a0d522f75804d87f7699bbcca006d439f6) Thanks [@coopbri](https://github.com/coopbri)! - fix(deps): update better-auth to 1.7.7

  Pulls in the upstream security fix released in the 1.7.3 to 1.7.7 range.

## 0.1.0

### Minor Changes

- [#26](https://github.com/omnidotdev/signet-app/pull/26) [`a14e6f0`](https://github.com/omnidotdev/signet-app/commit/a14e6f07b02f22ffc242e258d632b51218c0ce1c) Thanks [@coopbri](https://github.com/coopbri)! - feat(sign): sign documents in-app, with saved signatures

  A signer who is signed in can now sign a document from inside the app: the document detail page shows a Sign action when it is the viewer's turn, opening the full signing experience (`/documents/$id/sign`) without needing the emailed link. The signing capability is resolved server-side through a `sign-as-me` proxy, so the token never reaches the browser.

  Signed-in users get a saved signature reused across their documents and devices (stored via `/api/signet/me/signature`); anonymous signers keep the existing per-device memory. Signature adoption is device-aware: touch devices lead with Draw, desktop leads with Type, and Upload is always last.

- [#34](https://github.com/omnidotdev/signet-app/pull/34) [`f23edba`](https://github.com/omnidotdev/signet-app/commit/f23edba1071aabb3d4d88fda66e7396829b9cee5) Thanks [@coopbri](https://github.com/coopbri)! - feat(documents): add checkbox fields to the editor and signing

  Senders can now place checkbox fields in the field editor (alongside signature, initials, date, and text), and signers can tick them while signing. A ticked box is drawn into the signed PDF. Checkboxes are optional, so they are not part of the required-field tour.

- [#33](https://github.com/omnidotdev/signet-app/pull/33) [`6f64518`](https://github.com/omnidotdev/signet-app/commit/6f64518b97e3a389984fefbbba116729ae934759) Thanks [@coopbri](https://github.com/coopbri)! - feat(documents): edit a pending signer on a sent document

  On a sent document, the owner can now fix a typo in a signer's name or reassign the email of someone who has not yet signed. An "Edit" action on each pending signer opens a dialog; saving a new email reissues the signing link and re-sends it. Signed or declined signers cannot be changed.

- [#36](https://github.com/omnidotdev/signet-app/pull/36) [`a1910bb`](https://github.com/omnidotdev/signet-app/commit/a1910bb40f023913b27353bb91a9fa073295d80c) Thanks [@coopbri](https://github.com/coopbri)! - feat(documents): add dropdown and radio fields to the editor and signing

  Senders can place dropdown and radio fields and edit their choices (a comma-separated Options input shown when the field is selected). Signers pick one choice while signing, and the selection is drawn into the signed PDF.

- [#35](https://github.com/omnidotdev/signet-app/pull/35) [`39ce7a0`](https://github.com/omnidotdev/signet-app/commit/39ce7a01d9d76a11ef1f8bacf713379733a528d5) Thanks [@coopbri](https://github.com/coopbri)! - feat(documents): manage signers from the draft editor

  The draft field editor now has a signer roster: add a signer, edit a signer's name/email, or remove a signer (with confirmation; the last signer cannot be removed). This closes the gap where signers could only be set at upload and never changed afterward.

- [#43](https://github.com/omnidotdev/signet-app/pull/43) [`010e219`](https://github.com/omnidotdev/signet-app/commit/010e219b7cb6b0d8d46ced62f87e0672dadb3c1a) Thanks [@coopbri](https://github.com/coopbri)! - feat(documents): scattered radio groups and fillable dates

  Radio fields are now individual buttons placed anywhere on the page and linked by a Group name (set a Label and Group per button in the editor); selecting one clears the others in its group. Date fields are now editable at signing, defaulting to today, so a signer can enter an effective date or keep the default.

- [#42](https://github.com/omnidotdev/signet-app/pull/42) [`d43c7ec`](https://github.com/omnidotdev/signet-app/commit/d43c7ecab628c780fa2e053327b3d40cbd143ca6) Thanks [@coopbri](https://github.com/coopbri)! - feat(documents): required/optional fields and an auto date-signed field

  The field editor now has a Required toggle per field (signature, initials, text and date default to required; checkbox, dropdown and radio default to optional), and placing a signature automatically adds a "date signed" field above it. In the signer flow, required fields drive the next-field guide and block submitting until they are filled; optional fields can be left blank.

- [#39](https://github.com/omnidotdev/signet-app/pull/39) [`34feb80`](https://github.com/omnidotdev/signet-app/commit/34feb80db4d4c2f167f2fe757bf5b8f79209ed67) Thanks [@coopbri](https://github.com/coopbri)! - feat(documents): add and remove signers on a sent document

  On a sent document, the owner can now add another signer (an "Add signer" button by the Signers heading; they are emailed a link) and remove a still-pending signer (a confirmed, destructive action). Signed or declined signers and the last remaining signer cannot be removed.

- [#41](https://github.com/omnidotdev/signet-app/pull/41) [`0e16dbb`](https://github.com/omnidotdev/signet-app/commit/0e16dbbe06c3c0b8e93f70982b73a7430f2c82d9) Thanks [@coopbri](https://github.com/coopbri)! - feat(signing): color fields per signer and always show the next-field guide

  Signing fields are now tinted in the signer's assigned color (like the field editor and Adobe Sign), which also makes a prefilled date read clearly as filled. The floating next-field guide is now shown whenever a required field is still unfilled (previously it hid once the field was on screen and could be missing on load), so it is always discoverable, and it re-measures its arrow direction after the PDF renders.

### Patch Changes

- [#25](https://github.com/omnidotdev/signet-app/pull/25) [`a5ed9e9`](https://github.com/omnidotdev/signet-app/commit/a5ed9e9e135e01ba0233dad5cd471ca1adb8f953) Thanks [@coopbri](https://github.com/coopbri)! - feat(layout): show an Early Access badge beside the wordmark

  Adds the standard Omni "Early Access" pill to the right of the logo lockup in the header, matching the fleet pattern, while Signet is in early access.

- [#32](https://github.com/omnidotdev/signet-app/pull/32) [`9a51f00`](https://github.com/omnidotdev/signet-app/commit/9a51f003da4492b2bcb60afec2200d04bddcbfee) Thanks [@coopbri](https://github.com/coopbri)! - fix(header): show the Early Access badge on mobile

  The Early Access badge was hidden below the `sm` breakpoint, so it never appeared on mobile. It now shows next to the wordmark at every width (the nav links stay hidden on mobile, so there is room for it).

- [#27](https://github.com/omnidotdev/signet-app/pull/27) [`2602339`](https://github.com/omnidotdev/signet-app/commit/26023391c129676474b07505dfcbb041bbbe1758) Thanks [@coopbri](https://github.com/coopbri)! - chore(assets): add the Signet mark as a hosted PNG for emails

  Adds `public/email-logo.png` (the Signet mark in citrine), served at a stable URL so the notification emails can show the logo. Email clients cannot render the app's inline SVG, so a raster asset is required.

- [#44](https://github.com/omnidotdev/signet-app/pull/44) [`e2cdf1a`](https://github.com/omnidotdev/signet-app/commit/e2cdf1a42561239c0669e448b79b3e8147ce0024) Thanks [@coopbri](https://github.com/coopbri)! - fix(documents): make placed fields reliably draggable and easier to size in the editor

  The document page was a native button wrapping the field boxes, so interactive elements were nested inside a button; on hydration the browser re-parents them, which broke dragging and could misplace fields. The page is now a plain placement surface, so fields drag and reposition correctly. Default field sizes are larger (signatures most of all) and the resize handle is bigger and touch-friendly, so fields are easier to grab, move, and resize.

- [#38](https://github.com/omnidotdev/signet-app/pull/38) [`5d88acc`](https://github.com/omnidotdev/signet-app/commit/5d88acc3f09fe72a94a06599c5625bcd627fa84e) Thanks [@coopbri](https://github.com/coopbri)! - fix(pricing): construct the authz provider lazily so getPrices stops 500ing

  The authz provider throws at construction when `AUTHZ_API_URL` is unset, and it was built eagerly in the shared providers module. The public pricing page's `getPrices` imports that module for `billing`, so it threw an unhandled 500 even though billing itself degrades gracefully. Authz is now constructed on first use, so importing the module no longer requires authorization to be configured.

- [#29](https://github.com/omnidotdev/signet-app/pull/29) [`540137c`](https://github.com/omnidotdev/signet-app/commit/540137c690204af62ea1fa54cd18617bb91d1182) Thanks [@coopbri](https://github.com/coopbri)! - fix(sign): keep the next-field guide out of the way once the field is visible

  The floating next-field guide on the signing page stayed pinned to the bottom at all times, including a permanent "Review fields" button once everything was filled. It is now a true navigation aid: it only appears when the next field that needs input is off screen, fades out once that field scrolls into view, points up or down toward it, and retires entirely when there is nothing left to fill.

- [#37](https://github.com/omnidotdev/signet-app/pull/37) [`48ec5fe`](https://github.com/omnidotdev/signet-app/commit/48ec5fe9a8656b26954bed9966e959f7e035e94a) Thanks [@coopbri](https://github.com/coopbri)! - fix(documents): render the document preview with pdf.js

  The detail-page preview used a raw `<iframe>`, which renders inconsistently and often not at all on mobile. It now renders the PDF to page images with pdf.js (consistent everywhere, with a link fallback), and the heading reads "Signed document" once the document is sealed.

- [#24](https://github.com/omnidotdev/signet-app/pull/24) [`f65cd14`](https://github.com/omnidotdev/signet-app/commit/f65cd148ab932739cc81629b36dad59d96db2d56) Thanks [@coopbri](https://github.com/coopbri)! - fix(documents): allow the in-app document preview to load

  The global `X-Frame-Options: DENY` header blocked the same-origin preview iframe on the document detail page, so the viewer showed "refused to connect". The document-file endpoint now sends `SAMEORIGIN` while every other route keeps `DENY`, so the preview renders and cross-origin framing stays blocked.

- [#28](https://github.com/omnidotdev/signet-app/pull/28) [`a6133ee`](https://github.com/omnidotdev/signet-app/commit/a6133ee3d69af2816aa6d7b0cd542c55d2473461) Thanks [@coopbri](https://github.com/coopbri)! - fix(pricing): render the pricing page when billing is not configured

  `getPrices` threw an unhandled error when billing is disabled. On server render the route loader recovered it, but on client-side navigation the server function surfaced a 500 the loader could not catch, leaving `prices` undefined and crashing the page with "Something went wrong". The fallback to an empty list now lives in the server function itself, so the page always renders the free tier, and the route guards the price list as defense in depth.

- [#31](https://github.com/omnidotdev/signet-app/pull/31) [`f546152`](https://github.com/omnidotdev/signet-app/commit/f5461520046b14a218fad7335e0fc7b8a85acba3) Thanks [@coopbri](https://github.com/coopbri)! - fix(pricing): use the noop billing provider when billing is unconfigured

  When `BILLING_BASE_URL` is unset the app still wired the aether billing provider, so `getPrices` fetched an unset endpoint and threw. On client-side navigation that surfaced as an unhandled 500. Billing now falls back to the noop provider (empty prices, no network) when it is not configured, so the pricing page renders the free tier with no server error.

- [#30](https://github.com/omnidotdev/signet-app/pull/30) [`9ba51a8`](https://github.com/omnidotdev/signet-app/commit/9ba51a850baff20f8c063c44cecd3572f204adbf) Thanks [@coopbri](https://github.com/coopbri)! - fix(documents): keep the rename field from shifting the row

  Choosing "rename" on a document in the list swapped the title for a taller input, which grew the row and nudged everything below it. The display title and the rename field now share a fixed line height, so switching between them no longer shifts the row, and the field stays aligned with the status badge and the row actions.
