export const getIframeContentHeight = (iframe: HTMLIFrameElement) => {
  // Measure the body only: documentElement.scrollHeight is never less than the iframe's own height,
  // so including it would stop short content from shrinking the iframe below its 150px default.
  const body = iframe.contentDocument?.body;
  const bodyRectHeight = body?.getBoundingClientRect().height ?? 0;

  return Math.ceil(Math.max(bodyRectHeight, body?.offsetHeight ?? 0));
};
