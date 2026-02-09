# Gator - RSS Feed Aggregator CLI

A multi-user command-line RSS feed aggregator built with TypeScript, PostgreSQL, and Drizzle ORM. Gator allows you to follow your favorite RSS feeds and browse posts from all of them in one place.

## Features

- 🔐 Multi-user support (local authentication)
- 📰 Add and follow RSS feeds
- 🔄 Continuous background aggregation
- 📊 Browse posts from all your followed feeds
- 🗄️ PostgreSQL database for persistent storage
- ⚡ Built with TypeScript and Drizzle ORM

## Prerequisites

Before you begin, ensure you have the following installed:

- **Node.js** (v18 or higher)
- **PostgreSQL** (v16 or higher)
- **npm** (comes with Node.js)

## Installation

### 1. Clone the repository

```bash
git clone https://github.com/your-username/blog_aggregator.git
cd blog_aggregator
```

### 2. Install dependencies

```bash
npm install
```

### 3. Set up PostgreSQL

Start PostgreSQL service:

```bash
# On Linux/WSL
sudo service postgresql start

# On macOS
brew services start postgresql@16
```

Create the database:

```bash
# On Linux/WSL
sudo -u postgres psql

# On macOS
psql postgres
```

In the PostgreSQL shell:

```sql
CREATE DATABASE gator;
\q
```

### 4. Run database migrations

```bash
npm run generate
npm run migrate
```

### 5. Create configuration file

Create a file at `~/.gatorconfig.json` with your database connection string:

**For Linux/WSL:**
```json
{
  "db_url": "postgres://postgres:postgres@localhost:5432/gator?sslmode=disable"
}
```

**For macOS:**
```json
{
  "db_url": "postgres://your-username:@localhost:5432/gator?sslmode=disable"
}
```

Replace `your-username` with your macOS username.

## Usage

### User Management

**Register a new user:**
```bash
npm run start register <username>
```

**Login as an existing user:**
```bash
npm run start login <username>
```

**List all users:**
```bash
npm run start users
```

### Feed Management

**Add a new feed:**
```bash
npm run start addfeed "<feed-name>" "<feed-url>"
```

Example:
```bash
npm run start addfeed "TechCrunch" "https://techcrunch.com/feed/"
```

**List all feeds:**
```bash
npm run start feeds
```

**Follow an existing feed:**
```bash
npm run start follow "<feed-url>"
```

**View feeds you're following:**
```bash
npm run start following
```

**Unfollow a feed:**
```bash
npm run start unfollow "<feed-url>"
```

### Aggregator

**Start the feed aggregator** (runs continuously in the background):
```bash
npm run start agg <duration>
```

Examples:
```bash
npm run start agg 1m    # Fetch every 1 minute
npm run start agg 30s   # Fetch every 30 seconds
npm run start agg 1h    # Fetch every 1 hour
```

The aggregator will continuously fetch posts from all feeds in the database. Keep it running in a separate terminal window.

Press `Ctrl+C` to stop the aggregator.

### Browse Posts

**View latest posts from feeds you follow:**
```bash
npm run start browse [limit]
```

Examples:
```bash
npm run start browse      # Show 2 latest posts (default)
npm run start browse 10   # Show 10 latest posts
```

### Utility Commands

**Reset the database** (deletes all users, feeds, and posts):
```bash
npm run start reset
```

## Example Workflow

```bash
# 1. Register and login
npm run start register alice
npm run start login alice

# 2. Add some feeds
npm run start addfeed "Boot.dev Blog" "https://blog.boot.dev/index.xml"
npm run start addfeed "Hacker News" "https://news.ycombinator.com/rss"
npm run start addfeed "TechCrunch" "https://techcrunch.com/feed/"

# 3. Check what you're following
npm run start following

# 4. Start the aggregator in one terminal
npm run start agg 1m

# 5. In another terminal, browse your posts
npm run start browse 5
```

## Recommended RSS Feeds

Here are some popular RSS feeds to get started:

- **Tech News:**
  - TechCrunch: `https://techcrunch.com/feed/`
  - Hacker News: `https://news.ycombinator.com/rss`
  - Ars Technica: `https://feeds.arstechnica.com/arstechnica/index`

- **Programming:**
  - Boot.dev Blog: `https://blog.boot.dev/index.xml`
  - DEV Community: `https://dev.to/feed`
  - CSS-Tricks: `https://css-tricks.com/feed/`

- **General:**
  - BBC News: `http://feeds.bbci.co.uk/news/rss.xml`
  - The Verge: `https://www.theverge.com/rss/index.xml`

## Project Structure

```
blog_aggregator/
├── src/
│   ├── lib/
│   │   ├── db/
│   │   │   ├── index.ts           # Database connection
│   │   │   ├── schema.ts          # Database schema (Drizzle)
│   │   │   ├── migrations/        # Database migrations
│   │   │   └── queries/           # Database queries
│   │   │       ├── users.ts
│   │   │       ├── feeds.ts
│   │   │       ├── feed_follows.ts
│   │   │       └── posts.ts
│   │   ├── rss.ts                 # RSS feed fetching
│   │   └── utils.ts               # Utility functions
│   ├── commands.ts                # Command handlers
│   ├── middleware.ts              # Authentication middleware
│   ├── config.ts                  # Config file management
│   └── index.ts                   # Main entry point
├── drizzle.config.ts              # Drizzle configuration
├── tsconfig.json                  # TypeScript configuration
├── package.json
└── README.md
```

## Technologies Used

- **TypeScript** - Type-safe JavaScript
- **Node.js** - Runtime environment
- **PostgreSQL** - Relational database
- **Drizzle ORM** - TypeScript ORM
- **fast-xml-parser** - RSS feed parsing

## Development Scripts

```bash
npm run start          # Run the CLI
npm run generate       # Generate database migrations
npm run migrate        # Apply database migrations
```

## Troubleshooting

### Database Connection Issues

If you get database connection errors:

1. Verify PostgreSQL is running:
   ```bash
   sudo service postgresql status  # Linux/WSL
   brew services list              # macOS
   ```

2. Check your connection string in `~/.gatorconfig.json`

3. Test the connection:
   ```bash
   psql "postgres://postgres:postgres@localhost:5432/gator"
   ```

### Migration Issues

If migrations fail:

```bash
# Reset the database
sudo -u postgres psql -d gator -c "DROP SCHEMA public CASCADE;"
sudo -u postgres psql -d gator -c "CREATE SCHEMA public;"

# Regenerate migrations
rm -rf src/lib/db/migrations/*
npm run generate
npm run migrate
```

### "No user is currently logged in" Error

Make sure you've registered and logged in:

```bash
npm run start register <username>
npm run start login <username>
```

## Contributing

This is a learning project, but feel free to fork it and make it your own!

## License

MIT

## Author

Built as part of the Boot.dev backend development course.

## Acknowledgments

- [Boot.dev](https://boot.dev) for the excellent course material
- [Drizzle ORM](https://orm.drizzle.team/) for the amazing TypeScript ORM
- The open web and RSS feeds that make this possible!