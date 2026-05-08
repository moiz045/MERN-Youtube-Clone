import { configureStore } from "@reduxjs/toolkit";
import interactionReducer from "./slices/interactionSlice";

const store = configureStore({
  reducer: {
    interactions: interactionReducer,
  },
});

export default store;
