![Token Meter banner](images/banner.png)

# AI Token Meter

A browser extension that **estimates** token usage on claude.ai and chatgpt.com.

<p align="center">
  <img src="images/promo.png" alt="AI Token Meter for ChatGPT and Claude" />
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Manifest-V3-blue?logo=googlechrome&logoColor=white" alt="Manifest V3" />
  <img src="https://img.shields.io/badge/Version-0.5.0-2ea44f" alt="Version 0.5.0" />
  <img src="https://img.shields.io/badge/AI%20Platforms-ChatGPT%20%2B%20Claude-7c3aed" alt="ChatGPT and Claude" />
  <img src="https://img.shields.io/badge/Storage-Local%20only-16a34a" alt="Local storage" />
  <img src="https://img.shields.io/badge/License-MIT-yellow.svg" alt="MIT License" />
</p>

## Features
- Input and output estimates for the last message and current chat
- Tokens used (last 5 hours, today, all time) and left, based on a budget you set
- Reset countdown, low-budget warning and reset notification
- 7-day history, draggable card, light and dark mode

## Install (Chrome, Edge, Brave)
1. Click **Code > Download ZIP** on this page and unzip it.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and choose the folder that contains `manifest.json`.
4. Refresh claude.ai or chatgpt.com.

## Limitations
- Counts are estimates from visible text, not official figures.
- The budget and 5-hour timer are your own targets, not the real plan limits.
- Images, attached files, hidden instructions and some reasoning are not counted.
- A site layout change can stop the counting.

## Privacy
Chats are read in your browser to count them. Totals and chat addresses are stored locally, and nothing is sent to a server.

This project is not affiliated with Anthropic or OpenAI.
