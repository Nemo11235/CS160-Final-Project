import React from "react";
import "../App.css";
import axios from "../Utils/localApi";
import { useNavigate } from "react-router-dom";
import "./SignIn.scss";
import HeaderLogin from "../Components/Header/HeaderLogin";
import AccountImg from "../Images/account-img.png";

// Web demo: the original build required Google (Firebase) sign-in. The hosted
// demo lets anyone play right away as a guest; progress stays in this browser.
export function startGuestSession() {
  if (!localStorage.getItem("email")) {
    localStorage.setItem("email", "guest");
    localStorage.setItem("nameuser", "Guest");
    localStorage.setItem("profilePic", AccountImg);
  }
  const formField = new FormData();
  formField.append("email", localStorage.getItem("email"));
  formField.append("action", "add-admin");
  return axios({ method: "POST", url: "/api/user/create/", data: formField });
}

function SignIn() {
  const history = useNavigate();
  const playAsGuest = () => {
    startGuestSession().then(() => history("/profile"));
  };

  return (
    <div>
      <HeaderLogin></HeaderLogin>
      <div className="signin-frame">
        <h1 className="login">Ken U Guess</h1>
        <p className="guest-note">
          A Wordle-style word game with a head-to-head race mode.
          <br />
          No sign-in needed: your stats and custom words stay in this browser.
        </p>
        <div className="signin">
          <button className="signin-button" onClick={playAsGuest}>
            Play now
          </button>
        </div>
      </div>
    </div>
  );
}

export default SignIn;
