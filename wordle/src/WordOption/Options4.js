import React, { useState, useEffect } from "react";
import axios from "../Utils/localApi";
function Options() {
  const [word, setWord] = useState("default");
  useEffect(() => {
    Word1();
  });
  let Word1 = async () => {
    const email = localStorage.getItem("email");
    console.log(email);
    let formField = new FormData();
    formField.append("email", email);
    formField.append("action", word);
    await axios({
      method: "POST",
      url: "/api/user/getword/",
      data: formField,
    }).then((response) => {
      if (response.data.length != 5) {
        console.log(response.data);
      } else {
        console.log("Random word was generated:");
        console.log(response.data);
      }
      //keyword for single player
      localStorage.setItem("keyword", response.data);
      //keyword for multiplayer
      localStorage.setItem("multiKeyword", response.data);
    });
  };
  return (
    <div>
      <select
        className="custom-select"
        value={word}
        onChange={(e) => {
          const selectedWord = e.target.value;
          setWord(selectedWord);
        }}
      >
        <option value="ownword"> Your Own Word</option>
        <option value="default"> Default</option>
      </select>
    </div>
  );
}
export default Options;
