import "./globals.css";
import {SITE_URL} from "@/lib/game";
const desc="Run a 14 day Nigerian presidential campaign. One move a day, live X engagement, $MDT points on the leaderboard. Only a game, nothing more.";
export const metadata={
  metadataBase:new URL(SITE_URL),
  title:"Mandate Arena",
  description:desc,
  icons:{icon:"/mandate-logo.jpg"},
  openGraph:{title:"Mandate Arena",description:desc,url:"/",siteName:"Mandate Arena",images:[{url:"/mandate-logo.jpg"}],type:"website"},
  twitter:{card:"summary_large_image",title:"Mandate Arena",description:desc,images:["/mandate-logo.jpg"]},
};
export default function RootLayout({children}){return <html lang="en"><body>{children}</body></html>;}
