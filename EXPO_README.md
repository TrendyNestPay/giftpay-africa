# GiftPay Africa: Expo app

React Native (Expo SDK 52). Data is simulated and stored on-device (AsyncStorage).

## Run
    npm install
    npx expo install --fix      # aligns package versions to your SDK
    npx expo start              # scan QR with Expo Go

## Build an Android APK (EAS)
    npm i -g eas-cli
    eas login
    eas init                    # creates the Expo project, adds extra.eas.projectId
    eas build -p android --profile preview

## Using the Expo MCP
Push this folder to GitHub, link the repo to the project on expo.dev, then give the assistant the project name
(@owner/giftpay-africa) and branch to trigger `build_run` (ANDROID, profile `preview`).

## Before real money
Add a backend (auth, DB), KYC provider, payment/payout providers, crypto pricing/custody APIs,
gift card fraud checks, and the licences each country requires.
