import { createBrowserRouter } from "react-router-dom";

import { ValidationPage } from "@/pages/ValidationPage";

export const router = createBrowserRouter([
  {
    path: "/",
    element: <ValidationPage />,
  },
]);
