# Flappy Bird

A 1-player and local 2-player Flappy Bird clone in the browser. No build step.

## Play

Open `index.html` in a browser, or from this folder:

```bash
python3 -m http.server 5173
```

Then go to [http://localhost:5173](http://localhost:5173).

Use the **1P / 2P** toggle at the top to switch modes.

### Controls

- **1 Player:** click, tap, `Space`, `W`, or `↑` to flap.
- **2 Players (Last Bird Standing):**
  - **P1 (Yellow):** `W`, `Space`, or tap/click the **left half** of the screen.
  - **P2 (Red):** `↑`, `Enter`, or tap/click the **right half** of the screen.
  - Press `R` or flap after a round ends for a rematch.

Score is counted for each pipe you pass. In 2P mode, the higher score (or longer survivor on a tie) wins the round, and match wins are tracked during the session. Single-player best score is stored in the browser.
