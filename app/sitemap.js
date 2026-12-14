import {SITE_URL} from "@/lib/game";
export default function sitemap(){
  return [{url:SITE_URL,lastModified:new Date(),changeFrequency:"daily",priority:1}];
}
