<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
    <title>snake</title>
    <link rel="stylesheet" href="style.css">
</head>
<body>
    <div id="ground">

        <button id="musicBtn">🔊</button>

        <div id="topBar">
            <input type="text" name="score" id="score" disabled value="0">
            <div id="botToggle">
                <label for="bot">Auto play</label>
                <input type="checkbox" name="bot" id="bot">
            </div>
        </div>

        <div id="borderLine">
            <table id="playGround">
                <?php
                    $size = 30;
                    for ($i = 0; $i < $size; $i++) {
                        echo "<tr>";
                        for ($j = 0; $j < $size; $j++) {
                            echo "<td id='td$i,$j'></td>";
                        }
                        echo "</tr>";
                    }
                ?>
            </table>

            <div id="startScreen" class="overlay">
                <h1>SNAKE</h1>
                <button id="playBtn" class="main-btn">PLAY</button>
            </div>

            <div id="gameOverScreen" class="overlay hidden">
                <h1>GAME OVER</h1>
                <p id="finalScore">Score: 0</p>
                <button id="replayBtn" class="main-btn">REPLAY</button>
            </div>
        </div>

        <div id="controls">
            <button id="btnUp" class="ctrl-btn">▲</button>
            <div id="controlsRow">
                <button id="btnLeft" class="ctrl-btn">◀</button>
                <button id="btnDown" class="ctrl-btn">▼</button>
                <button id="btnRight" class="ctrl-btn">▶</button>
            </div>
        </div>
    </div>
</body>
<script src="logique.js"></script>
</html>