import "./globals.css";
import {SITE_URL} from "@/lib/game";
import {Analytics} from "@vercel/analytics/react";
const desc="Run a 14 day Nigerian presidential campaign. One move a day, live X engagement, $MDT points on the leaderboard. Only a game, nothing more.";
export const metadata={
  metadataBase:new URL(SITE_URL),
  title:"Mandate Arena",
  description:desc,
  icons:{icon:"/mandate-logo.jpg",apple:"/mandate-logo.jpg"},
  openGraph:{title:"Mandate Arena",description:desc,url:"/",siteName:"Mandate Arena",type:"website",
    images:[{url:"/og-v2.png",width:1200,height:630,alt:"Mandate Arena — 14 day Nigerian presidential campaign game"}]},
  twitter:{card:"summary_large_image",title:"Mandate Arena",description:desc,images:["/og-v2.png"]},
};
export default function RootLayout({children}){return <html lang="en"><body>{children}<Analytics/></body></html>;}
