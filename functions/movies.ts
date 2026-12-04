import { renderBrowse } from "./_shared/browse";
import { PagesContext } from "./_shared/page";

export const onRequestGet = (context: PagesContext) =>
  renderBrowse(context, "movie", "/movies");
