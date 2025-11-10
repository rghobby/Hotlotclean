import "./globals.css"; import React from "react";
export const metadata = { title:"HotLot — Buy Smarter", description:"Tell us your property dream and we'll fast track it.", openGraph:{ title:"HotLot — Buy Smarter", description:"Tell us your property dream and we'll fast track it." } };
export default function RootLayout({ children }:{ children:React.ReactNode }){ return (<html lang="en"><body>{children}</body></html>); }
