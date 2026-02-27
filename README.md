# Form Web App

A simple, robust React web app demonstrating advanced form submission handling including mock API interactions, retry logic for temporary failures, and prevention of duplicate submissions.

## Getting Started

1. Set up dependencies:
```bash
npm install
```

2. Run the development server:
```bash
npm run dev
```

## Features and Logic Explained

### State Transitions
The application maintains a clear state machine for the form submission process using the `appState` variable, which can be:
- `idle`: The initial state, ready for user input.
- `pending`: The form is currently submitting a request. The UI is disabled, and a pending indicator is shown.
- `retrying`: Similar to pending, but indicates that a previous attempt failed with a 503 error and the system is automatically trying again. Displays the current retry count.
- `success`: The mock API responded with a 200 OK. The record is added to the UI, the form resets, and transitions back to `idle` after 3 seconds.
- `error`: Failed after maximum retries or hit an unknown error. The UI re-enables to allow the user to modify input or try again manually.

A visual progress strip at the bottom of the card changes colors based on these states (Blue/Gray -> Yellow -> Orange -> Green / Red). 

### Retry Logic
The application expects responses to potentially fail with a 503 Status Code (Temporary Failure). 
If this happens, the `handleSubmit` function catches the error and evaluates the retry mechanism:
- Uses an Exponential Backoff strategy to avoid hammering the "server" immediately.
- Attempt 1 fails -> wait 1s -> attempt 2 fails -> wait 2s -> attempt 3 fails -> wait 4s -> Error.
- Configured via `MAX_RETRIES` (default 3). 
- If successful resolving during a retry, it cleanly transitions to the success state.

### Preventing Duplicate Submissions
Duplicate records are prevented on two fronts:
1. **Immediate UI Block:** As soon as the user clicks "Submit", the `appState` transitions to `pending`. This state disables the submit button and the input fields ensuring the user cannot accidentally (or maliciously) trigger a double-click submission while the current request is in flight.
2. **Logic-Level Hash Check:** When a submission succeeds, a unique hash consisting of the `email` and `amount` (`"email@example.com|100"`) is added to a `useRef` Set (`submittedHashes`). If the user later tries to submit exactly the same data combo, the form blocks it immediately with an error message in the UI: *"This exact email and amount combination has already been successfully submitted."*

## Mock API Behavior
The API (`src/api/mockApi.ts`) is designed to randomly respond in one of three ways (~33% chance each) to robustly test our edge-case logic:
1. **Success (200):** Immediate resolution (~300ms).
2. **Temporary Failure (503):** Immediate rejection simulating server overload.
3. **Delayed Success (200):** Resolves successfully but artificially delayed by 5-10 seconds to test UI consistency while waiting.
