import { XMLParser } from "fast-xml-parser";

export type RSSItem = {
  title: string;
  link: string;
  description: string;
  pubDate: string;
};

export type RSSFeed = {
  channel: {
    title: string;
    link: string;
    description: string;
    item: RSSItem[];
  };
};

export async function fetchFeed(feedURL: string): Promise<RSSFeed> {
  // Fetch the feed data
  const response = await fetch(feedURL, {
    headers: {
      "User-Agent": "gator",
    },
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch feed: ${response.statusText}`);
  }

  const xmlText = await response.text();

  // Parse the XML
  const parser = new XMLParser();
  const result = parser.parse(xmlText);

  // Extract the channel field
  if (!result.rss || !result.rss.channel) {
    throw new Error("Invalid RSS feed: missing channel");
  }

  const channel = result.rss.channel;

  // Extract metadata
  if (!channel.title || !channel.link || !channel.description) {
    throw new Error("Invalid RSS feed: missing required channel fields");
  }

  const title = channel.title;
  const link = channel.link;
  const description = channel.description;

  // Extract feed items
  let items: RSSItem[] = [];

  if (channel.item) {
    const itemsArray = Array.isArray(channel.item) ? channel.item : [channel.item];

    for (const item of itemsArray) {
      // Skip items with missing or invalid fields
      if (!item.title || !item.link || !item.description || !item.pubDate) {
        continue;
      }

      items.push({
        title: item.title,
        link: item.link,
        description: item.description,
        pubDate: item.pubDate,
      });
    }
  }

  // Assemble and return the result
  return {
    channel: {
      title,
      link,
      description,
      item: items,
    },
  };
}