import {cache} from 'react';
import {unstable_cache} from 'next/cache';
import {createHash} from 'node:crypto';
import {state} from './cms';
import {lilyContent} from '../src/cms/lily-content';
import seed from './seed.json';

export const contentTag='restaurant-public-v1';
const readPublished=async()=>JSON.parse((await state()).published);

// One entry for all public paths. Never put drafts or failed reads in the cache.
export async function publicSnapshot(){
  if(process.env.STOREFRONT_DEMO!=='false')return lilyContent(structuredClone(seed));
  if(process.env.VERCEL_ENV!=='production'||!process.env.DATABASE_URL)return readPublished();
  const scope=createHash('sha256').update(process.env.DATABASE_URL).digest('hex');
  return unstable_cache(readPublished,[contentTag,scope],{
    tags:[contentTag],revalidate:86400
  })();
}

export const publishedContent=cache(async ():Promise<any|null>=>{
  try{
    return await publicSnapshot();
  }catch(error){
    console.error('Public content prefetch failed:',error instanceof Error?error.name:'unknown');
    return null;
  }
});
