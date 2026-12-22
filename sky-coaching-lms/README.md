# Sky Coaching Center — LMS (Frontend Demo)

A frontend-only management system for Sky Coaching Center: students, batches and timetable, fees, instructors, expenses, reports and settings.

**Stack:** React 18 + Vite, JavaScript, Tailwind CSS v4, React Router, React Hook Form, Recharts, Lucide icons. Data is stored in the browser's LocalStorage, so there is no backend.

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # production build in dist/
npm run preview    # serve the production build
```

## Demo login

| Email | Password |
|---|---|
| `admin@skycoaching.pk` | `admin123` |

The login screen also has a **Fill for me** button.

## Project structure

```
src/
  App.jsx, main.jsx, index.css
  context/      ToastContext, DataContext (LocalStorage store), AuthContext, ActionsContext (global modals)
  layout/       AppLayout, Sidebar, Navbar, Logo, navigation
  pages/        Login, Dashboard, Students, StudentProfile, Batches, Fees, Instructors,
                InstructorProfile, Expenses, Reports, Settings, NotFound
  components/
    ui/         Button, Card, Badge, StatCard, Modal, ConfirmDialog, DataTable, Pagination,
                FormField, MultiSelect, FileUpload, DateRangeFilter, EmptyState, misc
    charts/     Recharts wrappers
    students/ fees/ batches/ instructors/ expenses/   feature forms, receipt, timetable
  hooks/        useTableControls, useNotifications, useClickOutside
  utils/        date, format, ids, fees (ledger engine), schedule (clash detection),
                export (CSV + print), files, metrics
  data/seed.js  demo data: 20 students, 5 instructors, 8 batches, payments, expenses
```

## Data and resetting it

- Everything is saved under the LocalStorage key `sky-lms-data-v1`.
- To reload the demo data, use **Settings → Data & activity log → Reset demo data**. You can also export or import a JSON backup there.

## Limitations of this frontend-only version

- **Login is simulated.** The password is checked in the browser, so this is not real authentication or security. Do not use it for real data until it has a backend.
- **Data lives in one browser.** It isn't shared between devices or users, it's lost if the browser storage is cleared, and it's limited to about 5 MB (photos and attachments are compressed for this reason).
- SMS and WhatsApp reminders are not sent; the app only shows in-app notifications.
- Exports are CSV files (Excel opens them). For PDF, use the browser's "Save as PDF" in the print dialog.
