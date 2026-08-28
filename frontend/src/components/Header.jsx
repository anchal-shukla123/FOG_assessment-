import React from "react";
import { Eye, Cpu } from "lucide-react";
import "../styles/Header.css";

function Header() {
  return (
    <header className="header">
      <div className="header-inner">
        <div className="header-brand">
          <div className="header-icon-wrapper">
            <Eye size={22} className="header-icon" />
          </div>
          <div className="header-title-group">
            <span className="header-title">CV Scoreboard Extraction</span>
            <span className="header-subtitle">FOG Technologies Assessment</span>
          </div>
        </div>

        <div className="header-badge">
          <div className="header-badge-dot" />
          <span className="header-badge-text">System Online</span>
        </div>
      </div>
    </header>
  );
}

export default Header;
