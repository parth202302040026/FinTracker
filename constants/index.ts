export const sidebarLinks = [
  { imgURL: "/icons/home.svg",          route: "/",                  label: "Dashboard"      },
  { imgURL: "/icons/dollar-circle.svg", route: "/my-banks",          label: "My Banks"       },
  { imgURL: "/icons/transaction.svg",   route: "/transaction-history", label: "Transactions" },
  { imgURL: "/icons/money-send.svg",    route: "/payment-transfer",  label: "Transfer"       },
  { imgURL: "/icons/monitor.svg",       route: "/budget-planner",    label: "Budget Planner" },
  { imgURL: "/icons/home.svg",          route: "/security",          label: "Security"       },
];

export const TEST_USER_ID = "6627ed3d00267aa6fa3e";
export const TEST_ACCESS_TOKEN = "access-sandbox-229476cf-25bc-46d2-9ed5-fba9df7a5d63";

export const ITEMS = [
  {
    id: "6624c02e00367128945e",
    accessToken: "access-sandbox-83fd9200-0165-4ef8-afde-65744b9d1548",
    itemId: "VPMQJKG5vASvpX8B6JK3HmXkZlAyplhW3r9xm",
    userId: "6627ed3d00267aa6fa3e",
    accountId: "X7LMJkE5vnskJBxwPeXaUWDBxAyZXwi9DNEWJ",
  },
];

export const topCategoryStyles = {
  "Food and Drink": {
    bg: "bg-[#1a1d2e]", circleBg: "bg-[#6c63ff]/20",
    text: { main: "text-white", count: "text-[#a78bfa]" },
    progress: { bg: "bg-[#2a2d3e]", indicator: "bg-gradient-to-r from-[#6c63ff] to-[#a78bfa]" },
    icon: "/icons/monitor.svg",
  },
  Travel: {
    bg: "bg-[#1a1d2e]", circleBg: "bg-cyan-500/20",
    text: { main: "text-white", count: "text-cyan-400" },
    progress: { bg: "bg-[#2a2d3e]", indicator: "bg-gradient-to-r from-cyan-500 to-cyan-300" },
    icon: "/icons/coins.svg",
  },
  default: {
    bg: "bg-[#1a1d2e]", circleBg: "bg-pink-500/20",
    text: { main: "text-white", count: "text-pink-400" },
    progress: { bg: "bg-[#2a2d3e]", indicator: "bg-gradient-to-r from-pink-500 to-pink-300" },
    icon: "/icons/shopping-bag.svg",
  },
};

export const transactionCategoryStyles = {
  "Food and Drink": {
    borderColor: "border-pink-600", backgroundColor: "bg-pink-500",
    textColor: "text-pink-400", chipBackgroundColor: "bg-pink-500/10",
  },
  Payment: {
    borderColor: "border-green-600", backgroundColor: "bg-green-500",
    textColor: "text-green-400", chipBackgroundColor: "bg-green-500/10",
  },
  "Bank Fees": {
    borderColor: "border-yellow-600", backgroundColor: "bg-yellow-500",
    textColor: "text-yellow-400", chipBackgroundColor: "bg-yellow-500/10",
  },
  Transfer: {
    borderColor: "border-blue-600", backgroundColor: "bg-blue-500",
    textColor: "text-blue-400", chipBackgroundColor: "bg-blue-500/10",
  },
  Processing: {
    borderColor: "border-gray-600", backgroundColor: "bg-gray-500",
    textColor: "text-gray-400", chipBackgroundColor: "bg-gray-500/10",
  },
  Success: {
    borderColor: "border-green-500", backgroundColor: "bg-green-500",
    textColor: "text-green-400", chipBackgroundColor: "bg-green-500/10",
  },
  Travel: {
    borderColor: "border-cyan-600", backgroundColor: "bg-cyan-500",
    textColor: "text-cyan-400", chipBackgroundColor: "bg-cyan-500/10",
  },
  default: {
    borderColor: "border-[#6c63ff]", backgroundColor: "bg-[#6c63ff]",
    textColor: "text-[#a78bfa]", chipBackgroundColor: "bg-[#6c63ff]/10",
  },
};
