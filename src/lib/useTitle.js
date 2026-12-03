import { useEffect } from 'react';

const SITE = 'Aafin K S';

// Sets the browser-tab title (also what Google and shared links show) for each page
export const useTitle = (title) => {
  useEffect(() => {
    document.title = title ? `${title} | ${SITE}` : `${SITE} | Digital Marketing Manager in Qatar`;
  }, [title]);
};
