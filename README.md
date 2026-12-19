# بلوت · Balot Calculator

Arabic scorekeeper for two teams, built with React, TypeScript and Vite.

[Open the calculator](https://balot-152-m7k4.walidalmuhaidib.chatgpt.site) (owner sign-in required).

For a local copy, download [Balot.html](./Balot.html) and open it in a browser. It contains the complete calculator and works offline.

Choose 16, 26 or 44 under **لنا** or **لهم**, or type the round points. Tap **تسجيل** to save. The first team with at least 152 points and a lead wins. A tie continues until a team pulls ahead. Scores stay in the current browser.

## Development

Use Node.js 24 and npm.

```sh
npm ci
npm run dev
```

Run `npm test` for scoring tests and `npm run build` to produce the static site in `dist/`. Serve from the root of a domain for the web app manifest. In Safari, use Share → Add to Home Screen.
