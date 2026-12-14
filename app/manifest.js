export default function manifest(){
  return {
    name:"Mandate Arena",
    short_name:"Mandate",
    description:"Run a 14 day Nigerian presidential campaign. One move a day, live X engagement, $MDT leaderboard.",
    start_url:"/",
    scope:"/",
    display:"standalone",
    orientation:"portrait",
    background_color:"#f7f5ef",
    theme_color:"#0b5a3a",
    icons:[{src:"/mandate-logo.jpg",sizes:"512x512",type:"image/jpeg",purpose:"any"}],
  };
}
