# LootDrop

LootDrop is a one-page Vite app that lists currently available free Steam giveaways.

The page fetches active Steam offers from the GamerPower giveaways API, filters out expired items, and presents the results as browsable cards. Each card includes the offer art, giveaway type, end date, original value when available, a Steam search link, and the GamerPower claim link.

## Features

- Fetches Steam giveaways from `https://www.gamerpower.com/api/giveaways?platform=steam`
- Groups results by offer type, with Games first, then Early Access, DLC, and Other
- Lets visitors filter the page by giveaway type
- Keeps the current section title sticky while scrolling, with a quick Top link
- Shows game prices as crossed-out original value plus Free
- Uses Tailwind CSS and DaisyUI for the UI

## Development

```bash
yarn install
yarn dev
```

## Build

```bash
yarn build
```

The app is static and is intended to deploy cleanly on Vercel.
