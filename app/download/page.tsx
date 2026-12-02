import type {Metadata} from 'next';
import {AppDownload} from '@/components/mobile-app';
export const metadata:Metadata={title:'Get the Clover app — Android & iPhone',description:'Install Clover on your home screen and discover independent stores nearby.'};
export default function DownloadPage(){return <AppDownload/>}
