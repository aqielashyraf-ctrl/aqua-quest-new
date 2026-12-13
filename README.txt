# AQUA QUEST — New separate app

This is a separate React + Vite project. It does not overwrite your existing AQUA QUEST folder.

## 1. Install and run
1. Install Node.js if it is not already installed.
2. Extract this ZIP.
3. Open the `aqua-quest-new` folder.
4. Click the folder address bar, type `cmd`, and press Enter.
5. In the black Command Prompt window, run:

   npm install

6. When it finishes, run:

   npm run dev

7. Open the local address shown (usually http://localhost:5173).

## 2. Online multiplayer (Firebase)
The solo game modes work without Firebase. To turn on online rooms:
1. Copy your existing project's `.env` file into this new `aqua-quest-new` folder.
2. Keep the same `VITE_FIREBASE_...` variable names.
3. In Firebase Console, make sure Anonymous Authentication is enabled.
4. Your Realtime Database rules must allow authenticated users to read/write the `aquaQuestNew` path. Do not make your entire database public. Ask for help setting secure rules before publishing.

This app stores its rooms under `aquaQuestNew/rooms`, separate from the original app's `rooms` data.

## 3. Build for hosting
Run:

   npm run build

The production files are created in the `dist` folder. You can deploy this separate folder/project to Vercel when ready.

## Included game modes
- Fish Detective
- Aquarium Rescue
- Fish Master Challenge
- Breeding Lab

Each mode includes five playable learning questions, explanations, scoring and a results screen.
