import {SITE_URL} from "@/lib/game";
export default function robots(){
  return {rules:{userAgent:"*",allow:"/",disallow:"/api/"},sitemap:SITE_URL+"/sitemap.xml"};
}
