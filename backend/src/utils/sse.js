/**
 * Writes one named Server-Sent Event and waits for writable backpressure.
 *
 * @param {import('express').Response} res
 * @param {string} event
 * @param {unknown} data
 * @returns {Promise<boolean>} Whether the client connection remains writable.
 */
export async function writeSseEvent(res, event, data) {
  if (res.destroyed || res.writableEnded) {
    return false;
  }

  if (res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`)) {
    return true;
  }

  await new Promise((resolve) => {
    const cleanup = () => {
      res.off('drain', onDrain);
      res.off('close', onClose);
    };
    const onDrain = () => {
      cleanup();
      resolve();
    };
    const onClose = () => {
      cleanup();
      resolve();
    };

    res.once('drain', onDrain);
    res.once('close', onClose);
  });

  return !res.destroyed;
}
