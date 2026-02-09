import { readConfig, setUser } from "./config.js";
import { createUser, getUserByName, deleteAllUsers, getUsers } from "./lib/db/queries/users.js";
import { 
  createFeed,
   getFeeds,
    getFeedByUrl,
     markFeedFetched,
      getNextFeedToFetch  } from "./lib/db/queries/feeds.js";
import { createFeedFollow, getFeedFollowsForUser, deleteFeedFollowByUserAndUrl} from "./lib/db/queries/feed_follows.js";
import { createPost, getPostsForUser } from "./lib/db/queries/posts.js";
import { fetchFeed } from "./lib/rss.js";
import { parseDuration, formatDuration, parsePublishedDate } from "./lib/utils.js";
import type { Feed, User } from "./lib/db/schema.js";

// Type for command handler functions (now returns Promise)
export type CommandHandler = (cmdName: string, ...args: string[]) => Promise<void>;

// Type for the commands registry
export type CommandsRegistry = Record<string, CommandHandler>;

// Register a command handler
export function registerCommand(
  registry: CommandsRegistry,
  cmdName: string,
  handler: CommandHandler
): void {
  registry[cmdName] = handler;
}

// Run a command from the registry (now async)
export async function runCommand(
  registry: CommandsRegistry,
  cmdName: string,
  ...args: string[]
): Promise<void> {
  const handler = registry[cmdName];
  if (!handler) {
    throw new Error(`Command "${cmdName}" not found`);
  }
  await handler(cmdName, ...args);
}

// Handler for the login command (now async and checks if user exists)
export async function handlerLogin(cmdName: string, ...args: string[]): Promise<void> {
  if (args.length === 0) {
    throw new Error("Username is required");
  }

  const username = args[0];
  
  // Check if user exists in database
  const user = await getUserByName(username);
  if (!user) {
    throw new Error(`User "${username}" does not exist`);
  }

  setUser(username);
  console.log(`User has been set to: ${username}`);
}

// Handler for the register command
export async function handlerRegister(cmdName: string, ...args: string[]): Promise<void> {
  if (args.length === 0) {
    throw new Error("Username is required");
  }

  const username = args[0];

  try {
    // Create the user in the database
    const user = await createUser(username);
    
    // Set the current user in config
    setUser(username);
    
    console.log(`User created successfully!`);
    console.log(user);
  } catch (error) {
    if (error instanceof Error && error.message.includes("unique")) {
      throw new Error(`User "${username}" already exists`);
    }
    throw error;
  }
}

// Handler for the reset command
export async function handlerReset(cmdName: string, ...args: string[]): Promise<void> {
  try {
    await deleteAllUsers();
    console.log("Database reset successfully!");
  } catch (error) {
    throw new Error("Failed to reset database");
  }
}

// Handler for the users command
export async function handlerUsers(cmdName: string, ...args: string[]): Promise<void> {
  const config = readConfig();
  const allUsers = await getUsers();

  if (allUsers.length === 0) {
    console.log("No users found");
    return;
  }

  for (const user of allUsers) {
    if (user.name === config.currentUserName) {
      console.log(`* ${user.name} (current)`);
    } else {
      console.log(`* ${user.name}`);
    }
  }
}

// Helper function to print feed details
function printFeed(feed: Feed, user: User): void {
  console.log(`Feed: ${feed.name}`);
  console.log(`URL: ${feed.url}`);
  console.log(`User: ${user.name}`);
  console.log(`ID: ${feed.id}`);
  console.log(`Created at: ${feed.createdAt}`);
  console.log(`Updated at: ${feed.updatedAt}`);
}

// Handler for the feeds command
export async function handlerFeeds(cmdName: string, ...args: string[]): Promise<void> {
  const allFeeds = await getFeeds();

  if (allFeeds.length === 0) {
    console.log("No feeds found");
    return;
  }

  for (const feed of allFeeds) {
    console.log(`* ${feed.feedName}`);
    console.log(`  URL: ${feed.feedUrl}`);
    console.log(`  User: ${feed.userName}`);
  }
}


// Handler for the addfeed command (now uses User from middleware)
export async function handlerAddFeed(cmdName: string, user: User, ...args: string[]): Promise<void> {
  if (args.length < 2) {
    throw new Error("addfeed requires two arguments: name and url");
  }

  const [name, url] = args;

  try {
    // Create the feed
    const feed = await createFeed(name, url, user.id);
    
    // Automatically follow the feed
    const feedFollow = await createFeedFollow(user.id, feed.id);
    
    console.log("Feed created successfully!");
    printFeed(feed, user);
    console.log(`\nYou are now following: ${feedFollow.feedName}`);
  } catch (error) {
    if (error instanceof Error && error.message.includes("unique")) {
      throw new Error("Feed with this URL already exists");
    }
    throw error;
  }
}

// Handler for the follow command (now uses User from middleware)
export async function handlerFollow(cmdName: string, user: User, ...args: string[]): Promise<void> {
  if (args.length === 0) {
    throw new Error("follow requires a URL argument");
  }

  const url = args[0];

  // Get the feed by URL
  const feed = await getFeedByUrl(url);
  if (!feed) {
    throw new Error(`Feed with URL "${url}" not found`);
  }

  try {
    // Create the feed follow
    const feedFollow = await createFeedFollow(user.id, feed.id);
    
    console.log(`Successfully followed: ${feedFollow.feedName}`);
    console.log(`User: ${feedFollow.userName}`);
  } catch (error) {
    if (error instanceof Error && error.message.includes("unique")) {
      throw new Error("You are already following this feed");
    }
    throw error;
  }
}

// Handler for the following command (now uses User from middleware)
export async function handlerFollowing(cmdName: string, user: User, ...args: string[]): Promise<void> {
  // Get all feed follows for the user
  const feedFollows = await getFeedFollowsForUser(user.id);

  if (feedFollows.length === 0) {
    console.log("You are not following any feeds");
    return;
  }

  console.log(`Feeds you are following:`);
  for (const feedFollow of feedFollows) {
    console.log(`* ${feedFollow.feedName}`);
  }
}

// Handler for the unfollow command (uses User from middleware)
export async function handlerUnfollow(cmdName: string, user: User, ...args: string[]): Promise<void> {
  if (args.length === 0) {
    throw new Error("unfollow requires a URL argument");
  }

  const url = args[0];

  try {
    const result = await deleteFeedFollowByUserAndUrl(user.id, url);
    console.log(`Successfully unfollowed feed at: ${url}`);
  } catch (error) {
    if (error instanceof Error) {
      throw error;
    }
    throw new Error("Failed to unfollow feed");
  }
}

// Scrape feeds function
async function scrapeFeeds(): Promise<void> {
  console.log("\n--- Fetching next feed ---");
  
  // Get the next feed to fetch
  const feed = await getNextFeedToFetch();
  
  if (!feed) {
    console.log("No feeds available to fetch");
    return;
  }

  console.log(`Fetching feed: ${feed.name}`);
  console.log(`URL: ${feed.url}`);

  try {
    // Mark the feed as fetched
    await markFeedFetched(feed.id);

    // Fetch the RSS feed
    const rssFeed = await fetchFeed(feed.url);

    console.log(`Found ${rssFeed.channel.item.length} posts`);

 let savedCount = 0;
    let skippedCount = 0;

    // Save the posts to the database
    for (const item of rssFeed.channel.item) {
      const publishedAt = item.pubDate ? parsePublishedDate(item.pubDate) : null;
      
      const post = await createPost(
        item.title,
        item.link,
        item.description || null,
        publishedAt,
        feed.id
      );

      if (post) {
        savedCount++;
        console.log(`  ✓ Saved: ${item.title}`);
      } else {
        skippedCount++;
        console.log(`  - Skipped (duplicate): ${item.title}`);
      }
    }

    console.log(`\nSummary: ${savedCount} saved, ${skippedCount} skipped`);
  } catch (error) {
    if (error instanceof Error) {
      console.error(`Error fetching feed: ${error.message}`);
    } else {
      console.error("Unknown error fetching feed");
    }
  }
}

// Handler for the agg command (updated with continuous loop)
export async function handlerAgg(cmdName: string, ...args: string[]): Promise<void> {
  if (args.length === 0) {
    throw new Error("agg requires a time_between_reqs argument (e.g., '1m', '30s')");
  }

  const durationStr = args[0];
  
  let timeBetweenRequests: number;
  try {
    timeBetweenRequests = parseDuration(durationStr);
  } catch (error) {
    if (error instanceof Error) {
      throw error;
    }
    throw new Error("Invalid duration format");
  }

  const formattedDuration = formatDuration(timeBetweenRequests);
  console.log(`Collecting feeds every ${formattedDuration}`);
  console.log("Press Ctrl+C to stop...\n");

  // Error handler for async operations
  const handleError = (error: unknown) => {
    if (error instanceof Error) {
      console.error(`Error in scrapeFeeds: ${error.message}`);
    } else {
      console.error("Unknown error in scrapeFeeds");
    }
  };

  // Run the first scrape immediately
  scrapeFeeds().catch(handleError);

  // Set up the interval for continuous scraping
  const interval = setInterval(() => {
    scrapeFeeds().catch(handleError);
  }, timeBetweenRequests);

  // Handle Ctrl+C gracefully
  await new Promise<void>((resolve) => {
    process.on("SIGINT", () => {
      console.log("\n\nShutting down feed aggregator...");
      clearInterval(interval);
      resolve();
    });
  });
}

// Handler for the browse command
export async function handlerBrowse(cmdName: string, user: User, ...args: string[]): Promise<void> {
  let limit = 2;

  // Parse optional limit argument
  if (args.length > 0) {
    const parsedLimit = parseInt(args[0], 10);
    if (isNaN(parsedLimit) || parsedLimit < 1) {
      throw new Error("Limit must be a positive integer");
    }
    limit = parsedLimit;
  }

  console.log(`\nFetching the latest ${limit} posts...\n`);

  const posts = await getPostsForUser(user.id, limit);

  if (posts.length === 0) {
    console.log("No posts found. Follow some feeds and run the aggregator!");
    return;
  }

  for (const post of posts) {
    console.log(`Title: ${post.postTitle}`);
    console.log(`URL: ${post.postUrl}`);
    console.log(`Feed: ${post.feedName}`);
    
    if (post.postDescription) {
      // Truncate description to first 100 characters
      const truncated = post.postDescription.length > 100 
        ? post.postDescription.substring(0, 100) + "..."
        : post.postDescription;
      console.log(`Description: ${truncated}`);
    }
    
    if (post.postPublishedAt) {
      console.log(`Published: ${post.postPublishedAt.toLocaleString()}`);
    }
    
    console.log("---");
  }

  console.log(`\nShowing ${posts.length} of your latest posts`);
}