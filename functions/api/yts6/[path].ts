import { proxyYts } from "../../_shared/ytsProxy";

export const onRequestGet = (context: { request: Request; params: Record<string, string | undefined> }) =>
  proxyYts(context, "yts6");
