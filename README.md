![Token Meter banner](images/banner.png)

# AI Token Meter

A browser extension that **estimates** token usage on claude.ai and chatgpt.com.

![Token Meter for ChatGPT and Claude](images/promo.png)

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
