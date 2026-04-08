# Finance Tracker — Expense Manager

A clean, fintech-style **Finance Manager / Expense Tracker** built with **React Native + Expo**. No backend — all data is stored locally via **AsyncStorage**.

## Features

- 💳 Gradient balance card (fintech-style)
- ➕ Add income / expense with form validation
- 🏷️ Category-based tracking (icons + colors)
- 📊 Monthly summary: total income, total expenses, remaining balance
- 📈 Category breakdown with animated gradient bars
- 🌗 Dark / Light mode toggle (persisted)
- 🧭 Bottom Tab Navigation (Home · Balances · Profile)
- ✨ Micro animations + smooth screen transitions
- ⌨️ Keyboard-aware forms (`KeyboardAvoidingView`)
- 🗑️ Long-press a transaction to delete
- 🪄 Smart empty states

## Tech Stack

- Expo SDK **54**
- React **19.1.0** · React Native **0.81.5**
- React Navigation v7 (native-stack + bottom-tabs)
- `@react-native-async-storage/async-storage`
- `expo-linear-gradient`
- `@expo/vector-icons`

## Setup

```bash
# 1. Install dependencies
npm install

# 2. Start the dev server
npx expo start
```

Scan the QR code with **Expo Go** (SDK 54). The versions here mirror a known-working Expo 54 project, so there should be no SDK mismatch with the Play Store Expo Go client.

## Project Structure

```
App2/
├── App.js
├── index.js
├── app.json
├── package.json
└── src/
    ├── components/
    │   ├── GradientCard.js
    │   ├── TransactionItem.js
    │   └── EmptyState.js
    ├── constants/
    │   └── categories.js
    ├── context/
    │   └── FinanceContext.js       # AsyncStorage-backed transactions
    ├── navigation/
    │   └── RootNavigator.js        # Tabs + modal stack
    ├── screens/
    │   ├── HomeScreen.js
    │   ├── BalancesScreen.js
    │   ├── ProfileScreen.js
    │   └── AddTransactionScreen.js
    └── theme/
        └── ThemeContext.js         # Light / dark tokens
```

## Build (APK)

Using **EAS Build** (recommended):

```bash
npm install -g eas-cli
eas login
eas build -p android --profile preview
```

This produces an installable `.apk` for internal testing.

## Usage

1. Open the app → Home tab.
2. Tap the **+** FAB to add a transaction.
3. Pick **Expense** or **Income**, enter amount, category, optional note.
4. View your month at a glance in **Balances**.
5. Toggle dark/light mode from **Profile**.
6. **Long press** any transaction to delete it.

## Notes

- All data stays on-device. Clearing app storage or tapping "Clear all data" in Profile wipes transactions permanently.
- Theme preference is persisted across launches.
