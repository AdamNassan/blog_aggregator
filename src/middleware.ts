import { readConfig } from "./config.js";
import { getUserByName } from "./lib/db/queries/users.js";
import type { User } from "./lib/db/schema.js";
import type { CommandHandler } from "./commands.js";

export type UserCommandHandler = (
  cmdName: string,
  user: User,
  ...args: string[]
) => Promise<void>;

export function middlewareLoggedIn(handler: UserCommandHandler): CommandHandler {
  return async (cmdName: string, ...args: string[]): Promise<void> => {
    // Get the current user from config
    const config = readConfig();
    if (!config.currentUserName) {
      throw new Error("No user is currently logged in");
    }

    // Get the user from the database
    const user = await getUserByName(config.currentUserName);
    if (!user) {
      throw new Error(`User "${config.currentUserName}" not found`);
    }

    // Call the handler with the user
    await handler(cmdName, user, ...args);
  };
}