import { Outlet } from "react-router-dom";
import SpaceBackground from "./SpaceBackground";
import NavBar from "./NavBar";

function Layout() {
    return (
        <>
            {/* Fixed animated background — behind everything */}
            <SpaceBackground />

            {/* NavBar sits above the background */}
            <NavBar />

            {/* Page content */}
            <div style={{ position: "relative", zIndex: 1, minHeight: "100vh" }}>
                <Outlet />
            </div>
        </>
    );
}

export default Layout;
