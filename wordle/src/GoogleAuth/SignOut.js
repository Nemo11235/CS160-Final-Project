import { useNavigate } from "react-router-dom";
import React from "react";
import "../ProfilePage/UserProfilePage.scss";

// Guest profile card. "Reset" wipes this browser's stats and saved game.
function SignOut() {
  const history = useNavigate();
  let photoURL = localStorage.getItem("profilePic");
  let nameUser = localStorage.getItem("nameuser");
  const resetGuest = () => {
    localStorage.clear();
    history("/");
  };

  return (
    <div className="card-top-left">
      <div>
        <h1 className="title4">{nameUser}</h1>
      </div>
      <div className="">
        <img src={photoURL} className="account-img" />
      </div>
      <div className="signout">
        <button className="sign-out" onClick={resetGuest}>
          Reset
        </button>
      </div>
    </div>
  );
}

export default SignOut;
