---
title: Privacy policy
aside: false
---

# Privacy policy

*Last updated December 19, 2026*

This policy covers the Kizuna apps for Android and Windows ("Kizuna", "the app"). Kizuna is free and open source. Its full source code is public on [GitHub](https://github.com/ohimeee/Kizuna), so anyone can check what this page says.

::: tip In short
Kizuna has no servers, no accounts, no ads and no analytics. Your library stays on your devices. If you turn on sync, it goes only to a private folder in your own Google Drive.
:::

## What stays on your device

Your library, categories, reading progress, history, downloaded chapters, settings and the app's logs are stored only on your device. Kizuna doesn't send them to the developer or anyone else. Backups you make are files on your device that you control.

## Websites you read from

Kizuna loads books, chapters and covers directly from the websites you choose to add. Those requests go from your device straight to those websites, so they see your IP address like any browser visit. Their own privacy policies apply. If a site asks you to pass a check, Kizuna shows its page so you can do it yourself, and keeps that site's cookies on your device.

## Sync through Google Drive (optional)

Sync is off until you choose **Sign in with Google** under More → Sync. When it's on:

- Kizuna asks Google for one permission only: `drive.appdata`, which lets the app store its own files in a hidden folder of your Google Drive. Kizuna can't see, open or change any other file in your Drive.
- Each of your devices writes one file to that folder. It holds your library titles, categories, which chapters you've read or bookmarked, where you stopped, your reading history, and the names of the sources those titles come from.
- Your devices read each other's files to stay in step. The files travel only between your devices and your Google account. The developer never receives them.
- On Android, sign-in goes through Google Play services. On Windows it opens Google's sign-in page in your browser, and Kizuna keeps the sign-in token in its own data folder on your computer.

Kizuna's use and transfer of information received from Google APIs adheres to the [Google API Services User Data Policy](https://developers.google.com/terms/api-services-user-data-policy), including the Limited Use requirements. Kizuna uses this data only to sync your reading between your own devices. It doesn't use it for ads, doesn't sell it, doesn't transfer it to anyone, and no person reads it.

## Feedback you choose to send

If you send a bug report or idea from inside the app, it becomes a public issue on GitHub. It contains the text you write plus the app version and your operating system, which the form shows before you send. Please don't include personal details. Nothing is sent unless you press Send.

## Updates and source lists

Kizuna checks GitHub for new versions of the app, and downloads lists of available sources from GitHub and from the source lists you add. These are ordinary downloads; they don't include anything about you or your library. If you turn on DNS over HTTPS in the settings (off by default), the provider you pick looks up website addresses for the app.

## Deleting your data

- **On a device:** uninstall Kizuna, or use More → Data and storage → Clear database.
- **Stop syncing:** More → Sync → Stop syncing signs that device out. On Windows it also deletes the sign-in token and asks Google to revoke it.
- **Synced files in Google Drive:** in Google Drive on the web, open Settings → Manage apps, find Kizuna, and choose *Delete hidden app data*.
- **Remove Kizuna's access to your Google account:** at [myaccount.google.com/permissions](https://myaccount.google.com/permissions).

## Children

Kizuna doesn't collect personal information from anyone, including children.

## Changes

If this policy changes, the new version will be posted on this page with a new date. Every change is public in [this site's GitHub repository](https://github.com/kizunaorg/kizunaorg.github.io).

## Contact

Questions about privacy: open an issue at [github.com/ohimeee/Kizuna/issues](https://github.com/ohimeee/Kizuna/issues).
