# GearShare — Campus & Local Equipment Rental Board

Complete full-stack web system built with HTML5, CSS3, Vanilla JS (ES Modules + MVC), Node.js, Express (ES Modules), SQLite, bcrypt, and JWT.

## Quick Setup (Windows PowerShell)

```powershell
npm install
copy .env.example .env
npm run seed
npm run dev
```

Open in browser: `http://localhost:3001`

### Sample Seed Accounts
| Email | Password |
| :--- | :--- |
| `alice@gearshare.local` | `password123` |
| `bob@gearshare.local` | `password123` |

## Media Asset Note
Add your own 3–5 second MP4 clip at `public/assets/gear-condition.mp4` so the `<video>` element plays your sample equipment condition check.

## Git Activity Tagging Guide (`activity-1` to `activity-6`)
- The root folder contains the complete, integrated **Activity 6** build.
- Starter snapshots for earlier milestones (`activity-1-app-a1.js`, `activity-3-model-local.js`, `activity-5-gears-inmemory.js`) are included inside `activity-snapshots/` so your team can commit and tag each stage (`git tag activity-1` ... `git tag activity-6`) cleanly as you build and document each activity.
- Remove the `activity-snapshots/` folder before your final `activity-6` tag if you want a clean production repo.
