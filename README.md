# Back Row

Video calls for watching things together. Use Chrome or Edge on a computer.

## Run it

1. Install Node.js 18 or newer from https://nodejs.org
2. Open a terminal in this folder and run:

       npm install
       npm start

3. Open http://localhost:3000

To try it alone, open the invite link in a second browser window.

## Call a friend

Camera and screen sharing only work on https links, so a friend can't use your
localhost address. With the app running, open a second terminal and run:

    npx cloudflared tunnel --url http://localhost:3000

It prints a link ending in trycloudflare.com. Open that link yourself, start a
call, press Copy link, and send it. It works while both terminals stay open,
and the address changes each time.

For a permanent address, put this folder on any host that runs Node and
supports WebSockets. Start command: `npm start`.

## Watching

- Press Share screen, pick the movie's tab, and turn on the tab audio switch.
- For full screen, come back to Back Row and press Full screen. The movie plays
  there with everyone's faces on it. Drag the faces, or press Face size.
- Keys: M mute, V camera, P pop out, F full screen.

## If a friend gets stuck on "connecting"

Some networks block direct connections and need a relay (TURN) server. Get one
from any TURN provider and set these before `npm start`:
TURN_URL, TURN_USER, TURN_PASS.

## Limits

- Up to 6 people. The sharer uploads one copy of the movie per viewer, at up to
  8 Mbps each, so big groups need a fast upload.
- Netflix, Prime Video and similar usually show up black when shared. That is
  their copy protection.
