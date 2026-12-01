# HPS Cybersecurity Suite

A reconstructed, runnable prototype containing:

- **Employee Reporting** — employees can submit suspicious activity or security incidents, view their own reports, and use a basic cybersecurity help assistant.
- **CyberPredict** — an analyst/engineer dashboard with synthetic alerts, risk scoring, anomaly indicators, and an incident queue.
- **Shared authentication** — one login gateway with role-based routing and a shared reports API.

> **Source-code note:** This is a new reconstruction based on the requirements and design decisions discussed for the capstone. It is not an export or recovery of the original code used by the hosted prototypes. The dashboards use synthetic demonstration data. No live HPS systems, networks, payment infrastructure, or threat feeds are connected.

## Requirements

- Node.js 18 or newer
- A modern browser

No third-party npm packages are required.

## Run locally

1. Extract the ZIP.
2. Open a terminal in the extracted `hps-cybersecurity-suite` folder.
3. Run:

   ```bash
   npm start
   ```

4. Open [http://localhost:3000](http://localhost:3000).

## Demo accounts

All demo accounts use the password `HPSdemo2026!`.

| User | Role | Destination |
|---|---|---|
| Hanae Wazzifi | Analyst | CyberPredict |
| Oumaima | Engineer | CyberPredict |
| Rqiya | Employee | Employee Reporting |
| Yasmine | Employee | Employee Reporting |

The login page routes users according to their role. There is no platform-selection screen.

## Project structure

```text
hps-cybersecurity-suite/
├── employee-reporting/
│   ├── index.html
│   ├── employee.css
│   └── employee.js
├── cyber-predict/
│   ├── index.html
│   ├── cyber.css
│   └── cyber.js
├── shared/
│   ├── index.html
│   ├── shared.css
│   ├── shared.js
│   └── server.js
├── data/
│   └── reports.json
├── package.json
└── README.md
```

## How the workflow works

1. A user signs in through the shared login.
2. The server checks the demo account and issues an HTTP-only session cookie.
3. Employee accounts are sent to Employee Reporting.
4. Analyst and Engineer accounts are sent to CyberPredict.
5. Employee reports are saved by the local server and appear in the CyberPredict incident queue.
6. An analyst can update a report's status in the dashboard.

## Important prototype limitations

- The accounts and password are demonstration credentials. Replace them with a real identity provider before any deployment.
- Sessions are held in server memory and are lost when the server restarts.
- The anomaly scores and alerts are simulated. They are not predictions from a trained model or observations from real HPS infrastructure.
- The employee chatbot is a local rule-based guidance assistant, not a connected generative AI service.
- This prototype is not production-hardened. Before deployment, implement a proper database, HTTPS, CSRF protection, rate limiting, secure password hashing, MFA, centralized logging, access reviews, secrets management, security testing, and the organization's approved retention policy.
- Do not enter real personal, customer, payment-card, credential, or confidential incident data.

## API overview

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/health` | Server health |
| POST | `/api/login` | Authenticate demo user |
| POST | `/api/logout` | End session |
| GET | `/api/me` | Current user |
| GET | `/api/reports` | List reports (employee sees own; analyst/engineer see all) |
| POST | `/api/reports` | Submit an employee report |
| PATCH | `/api/reports/:id` | Update report status (analyst/engineer only) |

## Customization

- Change demo accounts in `shared/server.js`.
- Adjust the employee experience in `employee-reporting/`.
- Adjust CyberPredict charts, sample alerts, and scoring logic in `cyber-predict/`.
- Replace the in-memory session and JSON-file persistence with approved enterprise services before deployment.
