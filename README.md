# SubTrack — Subscription Intelligence Platform

**All your subscriptions. One intelligent dashboard.**

SubTrack is a full-stack subscription management and recurring expense intelligence platform designed to help users manage subscriptions, monitor recurring expenses, track upcoming renewals, analyze spending patterns, and identify potential savings opportunities.

Built with a minimal, monochromatic design philosophy inspired by Linear, Notion, Vercel, Raycast, and Stripe Dashboard, SubTrack combines an elegant user interface with practical financial insights and intelligent subscription management.

---

## Table of Contents

- [Overview](#overview)
- [Features](#features)
- [Technology Stack](#technology-stack)
- [Project Architecture](#project-architecture)
- [Database Schema](#database-schema)
- [Financial Calculations](#financial-calculations)
- [Multi-Currency Support](#multi-currency-support)
- [Getting Started](#getting-started)
- [Demo Account](#demo-account)
- [Available Scripts](#available-scripts)
- [Screenshots](#screenshots)
- [Future Enhancements](#future-enhancements)

---

## Overview

Managing multiple subscriptions across different platforms can make it difficult to understand actual recurring expenses and identify unnecessary spending.

SubTrack addresses this problem by consolidating subscription information into a centralized dashboard.

It provides:

- Centralized subscription management.
- Accurate monthly and annual spending calculations.
- Upcoming renewal tracking.
- Spending analytics and visualizations.
- Duplicate and overlapping subscription detection.
- Usage-based potential savings estimates.
- Multi-currency expense management.
- Personalized subscription insights.

The platform is designed to provide users with better visibility and control over their recurring expenses.

---

## Features

### 1. Minimal Monochromatic Interface

A clean, modern interface built around a neutral visual language.

- Black-and-white color palette.
- Inter typography.
- Lucide icons.
- Tabular numerical alignment.
- Minimal borders and subtle shadows.
- Responsive layouts.
- Light, Dark, and System theme preferences.

### 2. Dashboard Overview

A centralized dashboard providing an overview of subscription activity and expenses.

- Normalized monthly subscription spending.
- Month-over-month spending comparison.
- Estimated annual expenditure.
- Active, paused, and cancelled subscription counts.
- Six-month historical spending chart.
- Monthly and yearly projection views.
- Category-wise spending breakdown.
- Five upcoming subscription renewals.
- Recent subscription activity log.

### 3. Subscription Management

Complete CRUD functionality for managing subscriptions.

- Add, edit, view, and delete subscriptions.
- Pause and resume subscriptions.
- Mark subscriptions as renewed or cancelled.
- Search subscriptions.
- Filter by category and status.
- Sort by renewal date, price, and name.
- Switch between table and card views.
- Track subscription usage frequency.
- View detailed subscription information.

**Supported billing cycles:**

- Weekly
- Monthly
- Quarterly
- Half-yearly
- Yearly

**Usage tracking:**

- Daily
- Weekly
- Monthly
- Rarely
- Never

### 4. Analytics & Subscription Intelligence

A dedicated analytics section for understanding recurring expenditure.

- Total monthly and annual expenditure.
- Average subscription cost.
- Highest and lowest subscription costs.
- Historical spending trends.
- Three, six, and twelve-month analysis.
- Category-wise spending distribution.
- Rule-based financial insights.
- Duplicate subscription detection.
- Category overlap awareness.
- Potential savings estimates.

Potential savings are calculated using manually recorded subscription usage and are presented as estimates for user review.

### 5. Renewal Calendar

An interactive calendar for monitoring subscription billing schedules.

- Monthly calendar interface.
- Upcoming renewal dates.
- Renewal amount indicators.
- Previous and next month navigation.
- Overdue renewal indicators.
- Click-to-inspect subscription details.
- Side-by-side upcoming renewal list on desktop.

### 6. Renewal Notifications

An in-app notification system for important subscription events.

- Upcoming renewals within seven days.
- Renewals due tomorrow.
- Renewals due today.
- Overdue renewal notifications.
- Read and unread notification states.
- Persistent notification records.

### 7. Subscription Intelligence

Additional functionality to identify potentially unnecessary or overlapping subscriptions.

**Duplicate Detection**
- Detect similar subscription names.
- Identify subscriptions from the same provider.
- Flag potentially duplicated entries
