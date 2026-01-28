/**
 * Checks if a URL is reachable.
 * 
 * Note: due to CORS (Cross-Origin Resource Sharing) restrictions in browsers,
 * we cannot read the response status code (e.g. 404 vs 200) for most external sites.
 * However, we CAN detect network errors (DNS failure, Connection refused, Timeout).
 * 
 * This allows us to filter out "dead" domains before sending them to the AI API.
 */
export const checkConnectivity = async (url: string): Promise<boolean> => {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 5000); // 5 second timeout

  try {
    // mode: 'no-cors' allows the request to be sent to any domain.
    // We get an "opaque" response (we can't read body/status), 
    // but if it resolves, the server exists and accepted the connection.
    await fetch(url, {
      method: 'HEAD', 
      mode: 'no-cors', 
      signal: controller.signal
    });
    clearTimeout(timeoutId);
    return true;
  } catch (error) {
    clearTimeout(timeoutId);
    // Fetch throws on network errors (DNS, Connection Refused) or Abort (Timeout)
    return false;
  }
};
