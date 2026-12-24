# The Virtual Bookshelf

I built The Virtual Bookshelf to keep track of the books on my physical shelves. On screen, a thick hardcover has room for its title to run across the spine. A slim paperback carries its title lengthwise. You can pull either one out, turn it over, and put it back where you’ll remember it.

[Open the live bookshelf](https://honeybooks.138.2.168.194.sslip.io/)

![The top two shelves of 2026 Books, with stacked and vertical spine titles beneath a dripping honeypot and a lit holiday tree](docs/screenshots/bookshelf.webp)

## Around the bookcase

- **Arrange a shelf.** Drag books between compartments. Right-click a spine to lean a book, lay it flat, or display the cover. Choose **Customize** to change the layout, wood finish, and room theme or sort by title, author, author surname, height, or spine color.
- **See what you’ve been reading.** The spotlight below the bookcase highlights finished books, four- and five-star reads, or books with notes while keeping each spine in place.
- **Share or back up the collection.** **Share shelf** saves a bookcase as a PNG. The account menu exports the whole library as JSON and can restore the shelves as copies.

![Studio Inspector beside the face-out books on December TBR, with Zen Timber, Modern Minimal, and Nordic Birch selected](docs/screenshots/customize-shelf.webp)

## Find a book you own

Press <kbd>⌘</kbd>+<kbd>K</kbd> or <kbd>Ctrl</kbd>+<kbd>K</kbd> to search across bookcases. In this library, typing `shore` finds both *Kafka on the Shore* and *Wild Dark Shore*.

![Library search for “shore” with the Wild Dark Shore entry from Top Books of 2026 highlighted](docs/screenshots/find-book.webp)

Choose **Show on shelf** to see exactly where the book sits. Here, *Wild Dark Shore* is fifth from the left on the second shelf.

![A gold outline marks Wild Dark Shore between Whistler and The Names on the Top Books of 2026 bookcase](docs/screenshots/cover-display.webp)

### On your phone

Swipe across books to scroll a row. Swipe the bar below the cabinet to change compartments, or tap the compartment name to open the map. Your browser remembers the last bookcase and your place in each one. Turn the phone on its side to put the controls next to the shelf.

Tap a spine to update your reading status, rate the book, move it, or **Open details**. Hold and drag to reorder books. **List** shows every title on the current bookcase, grouped by compartment. A reading filter takes you to a single match or lists the matching titles. Your phone's Back button or gesture closes whatever is open and returns you to the shelf.

**Add** starts in the compartment you're viewing. Enter a title and author under **Manual**, then expand **Optional edition details** if needed. When photo scanning is available, **Scan shelf photo** lets you start an empty shelf from the camera or an existing photo.

## Inside a book

Click a spine or choose **Open details**, then drag the book to rotate it through 360°. The inspector shows the cover, spine, and back at the edition’s proportions. In **Details**, you can check the publisher, ISBN, and dimensions, mark your reading progress, leave a star rating, or jot down a favorite passage. Dimensions are labeled as estimates when the catalog lacks measurements.

![Charlotte McConaghy’s Wild Dark Shore rotated to show its cover and spine beside the edition details, estimated dimensions, and reading controls](docs/screenshots/book-details.webp)

Use **Spine & Cover** to change the binding or artwork and **Shelf Position** to move the book to another compartment or bookcase.

## Add your books

Use **Add Book** to search Google Books and Open Library by title, author, or ISBN, or enter an edition by hand.

To import a physical shelf, choose **Scan Photo** and upload a photo of one or two rows. The app sends a resized image to Gemini to read the spines, then looks up matching editions. Review the matches, correct any titles, and choose **Keep photo layout** to assign each row to a compartment before adding the books. Scanning requires `GEMINI_API_KEY`.

## Run it locally

### Docker

```sh
docker compose up -d --build
```

Open [http://localhost:5173](http://localhost:5173) and create an account. You can start with an empty shelf or load the sample books. The Compose setup runs the frontend and API in one container and stores the SQLite database and uploaded images in a Docker volume.

Optional settings can go in a root `.env` file. `APP_PORT` changes the host port. `GOOGLE_BOOKS_API_KEY` is optional for catalog search. `GEMINI_API_KEY` enables photo scanning, and `GEMINI_MODEL` overrides the default model. If serving it through an HTTPS reverse proxy, set `FRONTEND_ORIGIN` to the public URL and `COOKIE_SECURE=true`.

### Development

Use Node.js 22.12 or newer and npm.

```sh
npm ci
[ -f backend/.env ] || cp backend/.env.example backend/.env
npm run build --workspace=packages/shared
touch backend/prisma/dev.db
npm run db:push
npm run dev
```

Vite serves the frontend at [http://localhost:5173](http://localhost:5173) and proxies requests to Fastify on port 3001. Put optional API keys in `backend/.env` for local development.

Run `npm test` for unit, API, and component tests. For browser tests, install Chromium with `npx playwright install chromium`, then run `npm run test:e2e`.

## Tech stack

The project is an npm workspaces TypeScript monorepo (`frontend`, `backend`, `packages/shared`). See [Architecture notes](docs/ARCHITECTURE.md) for design decisions and schema details.

- **Frontend:** React 19, TypeScript, Vite 7, Tailwind CSS v4, layered CSS 3D transforms, `@dnd-kit` for drag-and-drop, `lucide-react` icons, and `html-to-image` for PNG shelf exports.
- **Backend:** Node.js (22.12+), Fastify 5, Prisma ORM, SQLite, and Zod for request validation.
- **Shared workspace (`packages/shared`):** ISBN-10/ISBN-13 normalization, physical dimension estimation, spine visual synthesis, and shared Zod schemas.
- **External integrations:** Google Books API and Open Library API (with circuit-breaker failover and an SSRF-safe cover proxy), plus Google Gemini for shelf photo scanning.
- **Testing & deployment:** Vitest, Testing Library, Playwright for end-to-end browser tests, and Docker Compose for single-container deployment.
