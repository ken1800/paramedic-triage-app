# Paramedic Triage Intake App

A resilient, offline-first mobile app for logging emergency patient triage records in the field.
Built with **React Native (Expo, managed) + TypeScript** as a technical assessment.

The core requirement this app is built around: **a paramedic must never lose a record because
the network dropped.** Submissions are written to disk first, always, and a background-aware
sync engine drains the queue automatically the instant connectivity returns.

https://github.com/user-attachments/assets/28096c28-cd0b-4765-aac3-ed12fbf92510

---

## Quick start

```bash
yarn install
yarn start          # opens Expo Dev Tools / QR code
yarn android        # or: yarn ios / yarn web
```

Requires the [Expo Go](https://expo.dev/go) app on a physical device, or an Android/iOS
simulator. No backend to stand up — the API is fully simulated on-device (see below).

```bash
yarn test    # 20 unit tests — repository, sync engine, redux slice, validation
yarn lint
```

---

## Architecture

```
UI (screens/components)
   │  reads state via useSelector, calls submitTriage()
   ▼
useTriageController  (src/features/triage/useTriageController.ts)
   │  the ONLY seam the UI touches
   ├─ dispatches to Redux (UI state mirror)
   ├─ writes to TriageRepository (source of truth, on-device)
   └─ wires SyncEngine + connectivity/lifecycle listeners
   ▼
Data layer (src/data/)
   ├─ db/          TriageRepository interface + SQLite impl + in-memory impl (tests)
   ├─ api/         MockTriageApiClient — simulates POST /api/v1/triage
   └─ sync/        SyncEngine (queue draining) + useConnectivitySync (NetInfo/AppState)
```

**Separation of concerns is the main architectural bet here.** `TriageForm` and `TriageList`
are dumb — they don't know SQLite exists, and `SyncEngine` doesn't know React exists. Everything
composes through `src/data/container.ts`, a single file that wires a concrete repository and API
client together. Swapping SQLite for WatermelonDB, or the mock API for a real HTTP client, only
touches that one file.

### Layers

| Layer | File(s) | Responsibility |
|---|---|---|
| **UI** | `screens/TriageIntakeScreen.tsx`, `features/triage/TriageForm.tsx`, `TriageList.tsx` | Rendering + Formik/Yup validation. No persistence or network logic. |
| **State (Redux)** | `store/store.ts`, `features/triage/triageSlice.ts` | A **UI-facing mirror** of what's in SQLite — records, sync count, `isSyncing` flag. Redux is not the source of truth; the DB is. |
| **Controller** | `features/triage/useTriageController.ts` | The one hook UI code imports. Bridges repository + sync engine + Redux. |
| **Persistence** | `data/db/triageRepository.ts` (interface), `sqliteTriageRepository.ts` (impl), `inMemoryTriageRepository.ts` (test double) | CRUD over `expo-sqlite`. Repository pattern makes the backend swappable and testable without a native binding. |
| **Sync** | `data/sync/syncEngine.ts`, `useConnectivitySync.ts` | Plain TS class (no React) that drains the pending queue; a thin hook wires it to `NetInfo` + `AppState`. |
| **Mock network** | `data/api/mockTriageApi.ts` | Simulates `POST /api/v1/triage` with a 2s delay and a 30% random failure rate. |

State management: **Redux Toolkit**. Chosen over Context API because the app needs
cross-cutting, frequently-updated state (record list + live sync status) read from multiple
places (banner, list, form) — Redux Toolkit's `createSlice` gives that without prop-drilling or
re-render storms, and is what's specified as an acceptable "production-grade" option in the brief.

---

## Offline-first resilience engine

This is the requirement the whole architecture is designed around.

### 1. Offline interception

`useTriageController.submitTriage()` writes the record to SQLite **unconditionally, before any
network call is attempted**:

```ts
await triageRepository.insert(record);       // always succeeds, always fast
dispatch(recordUpserted(record));             // UI updates immediately
syncEngine.drainQueue().then(reload);         // best-effort, fire-and-forget
```

There's no branch on "am I online?" before saving — the save always happens, so there's no
failure path to handle at submit time. A record's initial `syncState` is `'pending'`. If the
best-effort `drainQueue()` call can't reach the network, that pending state simply persists —
there's no generic error screen, because saving locally *is* success from the paramedic's point
of view.

### 2. Local persistence

`expo-sqlite` (async API: `openDatabaseAsync` / `runAsync` / `getAllAsync`), chosen because it
ships in Expo Go with no custom dev client required — important for a fast, reliable demo/review
loop. One table, `triage_records`, tracks both the triage fields and sync bookkeeping
(`sync_state`, `sync_attempts`, `last_sync_error`).

### 3. Background sync queue

`SyncEngine.drainQueue()` (`src/data/sync/syncEngine.ts`):

- Reads everything the repository reports as `pending` or `failed`.
- Marks each `syncing`, calls the (mock) API, and on success marks `synced`; on failure marks
  `failed` and increments `sync_attempts` with the error message attached — nothing is dropped or
  silently discarded.
- Re-entrant-safe: a boolean guard means overlapping `drainQueue()` calls (e.g. a NetInfo event
  firing while a previous drain is still in flight) collapse into a no-op instead of double-submitting.
- Simple exponential backoff (`1s × 2^attempts`, capped at 30s) per record, tracked in memory, so
  a flaky connection doesn't hammer the mock API on every reconnect event.
- Emits a tiny event stream (`sync-start` / `sync-success` / `sync-failure` / `queue-drained`) that
  the controller hook subscribes to, to refresh the UI — this is the *only* thing that couples the
  engine back to the app.

`useConnectivitySync` (`src/data/sync/useConnectivitySync.ts`) is the trigger:

- Subscribes to `@react-native-community/netinfo`'s `addEventListener` and calls `drainQueue()`
  the instant the device transitions from offline → online.
- Also listens to `AppState` — if the app was backgrounded while offline and connectivity came
  back while it was minimized, the NetInfo listener may have fired with no one watching; on
  `AppState` returning to `'active'` it re-checks connectivity and drains again, so nothing is
  stuck waiting for the *next* network flap.
- All of this runs from the moment the app mounts — no user action needed to "resume" syncing.

**Caveat, stated plainly:** in Expo Go (no custom dev client), true OS-level background
execution (`expo-task-manager` / `expo-background-fetch`) isn't available. This app's sync is
"foreground-active" — it syncs immediately whenever the app is open and connectivity returns,
which is exactly the scenario the assessment's demo video exercises (app open, Airplane Mode
toggled off). A production build with `expo-dev-client` would additionally register a background
task for the case where connectivity returns while the app is fully backgrounded/killed; the
`SyncEngine` class itself is already decoupled from React/lifecycle concerns, so wiring it into a
background task later is a matter of calling `syncEngine.drainQueue()` from the task handler, not
a rewrite.

### 4. Simulating the network

`MockTriageApiClient` (`src/data/api/mockTriageApi.ts`) stands in for `POST /api/v1/triage`: a
2-second artificial delay plus a 30% random failure rate on every call. This proves the retry path
organically — you don't need to manually fake a bad connection to see a record go
`pending → syncing → failed → syncing → synced`; it happens on its own during normal use, and
Airplane Mode exercises the "actually offline" path deterministically for the demo.

---

## Device lifecycle handling

- **Foreground → background → foreground:** `useConnectivitySync` re-validates connectivity on
  every `AppState` transition to `'active'`, so returning to the app after it was backgrounded
  reliably re-triggers a drain if the device reconnected while minimized.
- **App relaunch:** `useTriageController` reloads the full record set from SQLite on mount —
  nothing lives only in memory, so a killed-and-reopened app doesn't lose pending records.
- **Overlapping triggers:** a NetInfo event, an AppState transition, and a manual submit can all
  try to trigger a sync around the same time; `SyncEngine`'s `isDraining` guard makes concurrent
  `drainQueue()` calls collapse into one pass instead of racing.

---

## UI notes

- Single-screen form (`TriageForm.tsx`): patient name, condition description, a 5-button priority
  selector, and a two-way status toggle (`Pending` / `In-Transit`). Validated with Formik + Yup
  (`features/triage/validation.ts`) — blank fields and an unselected priority block submission
  with inline errors, no alert dialogs, so a paramedic thumb-typing under pressure isn't
  interrupted mid-form.
- **Hazard color coding** (`theme/colors.ts`): Priority 1 (`#B71C1C`, deep red) and Priority 2
  (`#E64A19`, deep orange) are visually distinct from Priority 3–5 (amber → green) on every badge
  in the list, so critical cases are scannable at a glance without reading text.
- A persistent **connectivity banner** at the top of the screen reflects live state: online /
  offline, and how many records are queued or actively syncing — the paramedic always knows
  whether their last submission is safely on the server or safely on the device.
- Dark, high-contrast theme suited to field use (outdoor glare, low light).

---

## Testing

20 unit tests, `npm test` (Jest + `jest-expo` preset):

| File | Covers |
|---|---|
| `data/db/__tests__/inMemoryTriageRepository.test.ts` | Repository CRUD, `getPending` filtering, sync-state transitions, ordering |
| `data/sync/__tests__/syncEngine.test.ts` | Full drain on success, failure marking + attempt counting, retry after backoff, event ordering, concurrent-drain guard |
| `features/triage/__tests__/triageSlice.test.ts` | Reducers (`recordsLoaded`, `recordUpserted` insert/update, `syncingChanged`) and the `selectPendingCount` selector |
| `features/triage/__tests__/validation.test.ts` | Yup schema: required fields, priority range, status enum |

The sync engine and repository are tested against `InMemoryTriageRepository` — a second
implementation of the same `TriageRepository` interface the app uses at runtime — so the tests
run in plain Node under Jest with no native SQLite binding required, while still exercising the
exact same contract `SqliteTriageRepository` fulfills on-device.

---

## Project structure

```
App.tsx                          # Provider wiring (Redux, SafeArea) + entry screen
src/
  screens/
    TriageIntakeScreen.tsx       # Composes banner + form + list
  features/triage/
    TriageForm.tsx               # Formik form, priority/status selectors
    TriageList.tsx                # Record list + item rendering
    PriorityBadge.tsx            # Hazard-colored priority chip
    SyncStatusChip.tsx           # pending/syncing/synced/failed indicator
    triageSlice.ts                # Redux Toolkit slice (UI state mirror)
    useTriageController.ts       # UI's single seam into the data layer
    validation.ts                 # Yup schema
    types.ts
  components/
    ConnectivityBanner.tsx
  data/
    container.ts                  # composition root (DI)
    db/
      triageRepository.ts         # interface
      sqliteTriageRepository.ts   # expo-sqlite implementation
      inMemoryTriageRepository.ts # test double
    api/
      mockTriageApi.ts            # simulated POST /api/v1/triage
    sync/
      syncEngine.ts                # queue drain logic (no React)
      useConnectivitySync.ts      # NetInfo + AppState wiring
  store/
    store.ts
  theme/
    colors.ts
```

---

## What I'd do next with more time

- Register an `expo-task-manager` background fetch task (behind a custom dev client) so syncing
  also progresses while the app is fully backgrounded, not just foregrounded.
- Encrypt the local SQLite database at rest (`expo-sqlite` + `expo-secure-store` for a key), since
  patient data is sensitive even cached locally.
- Detox E2E test driving the actual Airplane Mode → submit → restore → auto-sync flow.
- Server-side idempotency (e.g. client-generated `id` as the dedupe key, already in place here)
  documented against a real backend contract.
