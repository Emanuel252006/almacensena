import React from "react";
import Navbar from "./Navbar";

const Home = ({ sidebarToggle, setSidebarToggle }) => {
  return (
    <Navbar
      sidebarToggle={sidebarToggle}
      setSidebarToggle={setSidebarToggle}
    />
  );
};

export default Home;
